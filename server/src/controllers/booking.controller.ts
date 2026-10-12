import { Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import prisma from '../config/db.js';
import { PricingService } from '../services/pricing.service.js';
import { TicketService } from '../services/ticket.service.js';
import { PaymentService } from '../services/payment.service.js';
import { sseService } from '../services/sse.service.js';

const createBookingSchema = z.object({
  facilityId: z.string().uuid(),
  vehicleId: z.string().optional(),
  vehicleType: z.enum(['MOTORCYCLE', 'SCOOTER', 'CAR', 'SUV', 'VAN', 'TRUCK']).default('CAR'),
  vehiclePlate: z.string().min(2).optional(),
  slotId: z.string().optional(),
  startTime: z.string(), // ISO string
  expectedEndTime: z.string(), // ISO string
  paymentMethod: z.enum(['ONLINE_GATEWAY', 'UPI_QR', 'CASH']).default('UPI_QR'),
});

export class BookingController {
  public static async createBooking(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const data = createBookingSchema.parse(req.body);

      const startTime = new Date(data.startTime);
      const expectedEndTime = new Date(data.expectedEndTime);

      if (expectedEndTime.getTime() <= startTime.getTime()) {
        return res.status(400).json({ success: false, message: 'End time must be after start time.' });
      }

      // Fetch facility and pricing
      const facility = await prisma.parkingFacility.findUnique({
        where: { id: data.facilityId },
        include: {
          pricingRules: true,
          slots: {
            where: {
              vehicleCategory: data.vehicleType,
              operationalStatus: 'AVAILABLE',
            },
          },
        },
      });

      if (!facility) {
        return res.status(404).json({ success: false, message: 'Parking facility not found.' });
      }

      if (facility.facilityStatus !== 'OPEN') {
        return res.status(400).json({ success: false, message: 'This facility is currently closed or under maintenance.' });
      }

      // Find matching pricing rule
      const rule = facility.pricingRules.find(r => r.vehicleCategory === data.vehicleType)
        || facility.pricingRules[0]
        || { hourlyRate: 50, dailyRate: 350 };

      // Calculate server-side authoritative pricing
      const pricing = PricingService.calculateEstimate(
        rule.hourlyRate,
        rule.dailyRate,
        startTime,
        expectedEndTime
      );

      // Unique booking reference
      const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randRef = crypto.randomBytes(2).toString('hex').toUpperCase();
      const bookingRef = `BK-${todayStr}-${randRef}`;

      // Begin atomic transaction to assign slot and reserve
      const result = await prisma.$transaction(async (tx) => {
        let assignedSlotId: string | null = null;
        let assignedSlotNumber: string | null = null;

        if (facility.modelType === 'BAY_ASSIGNED') {
          // If specific slot requested, check availability
          if (data.slotId) {
            const requestedSlot = await tx.parkingSlot.findFirst({
              where: {
                id: data.slotId,
                facilityId: facility.id,
                operationalStatus: 'AVAILABLE',
              },
            });
            if (!requestedSlot) {
              throw new Error('The selected parking slot is no longer available. Please choose another.');
            }
            assignedSlotId = requestedSlot.id;
            assignedSlotNumber = requestedSlot.slotNumber;
          } else {
            // Auto-assign first available slot
            const candidateSlot = facility.slots[0];
            if (!candidateSlot) {
              throw new Error('No available slots for this vehicle category at the facility.');
            }
            assignedSlotId = candidateSlot.id;
            assignedSlotNumber = candidateSlot.slotNumber;
          }

          // Mark slot RESERVED
          await tx.parkingSlot.update({
            where: { id: assignedSlotId },
            data: { operationalStatus: 'RESERVED' },
          });
        } else {
          // Capacity based
          if (facility.availableCapacity <= 0) {
            throw new Error('This facility has reached maximum capacity.');
          }
          await tx.parkingFacility.update({
            where: { id: facility.id },
            data: { availableCapacity: { decrement: 1 } },
          });
        }

        // Create booking
        const newBooking = await tx.booking.create({
          data: {
            bookingRef,
            userId,
            facilityId: facility.id,
            vehicleId: data.vehicleId || null,
            assignedSlotId,
            startTime,
            expectedEndTime,
            status: 'CONFIRMED',
            vehicleType: data.vehicleType,
            vehiclePlate: data.vehiclePlate,
            subtotal: pricing.baseAmount,
            taxAmount: pricing.taxAmount,
            totalAmount: pricing.totalAmount,
            paymentStatus: data.paymentMethod === 'CASH' ? 'PENDING' : 'COMPLETED',
            paymentMethod: data.paymentMethod,
          },
        });

        // Link slot currentBookingId
        if (assignedSlotId) {
          await tx.parkingSlot.update({
            where: { id: assignedSlotId },
            data: { currentBookingId: newBooking.id },
          });
        }

        // Generate Ticket & Base64 QR Code
        const ticketData = await TicketService.generateTicket(bookingRef, facility.id);
        const ticket = await tx.ticket.create({
          data: {
            bookingId: newBooking.id,
            ticketNumber: ticketData.ticketNumber,
            qrToken: ticketData.qrToken,
            qrCodeDataUrl: ticketData.qrCodeDataUrl,
            status: 'ACTIVE',
          },
        });

        // Create Payment record
        const receiptNumber = PaymentService.generateReceiptNumber();
        const payment = await tx.payment.create({
          data: {
            bookingId: newBooking.id,
            amount: pricing.totalAmount,
            currency: 'INR',
            paymentMethod: data.paymentMethod,
            gatewayTxnRef: `TXN-${Date.now()}`,
            paymentStatus: data.paymentMethod === 'CASH' ? 'PENDING' : 'SUCCESS',
            receiptNumber,
          },
        });

        // Create in-app notification
        await tx.notification.create({
          data: {
            userId,
            title: 'Booking Confirmed!',
            message: `Your parking reservation at ${facility.name} (${assignedSlotNumber ? `Slot ${assignedSlotNumber}` : 'Capacity Pass'}) is confirmed. Ticket: ${ticket.ticketNumber}`,
            type: 'BOOKING',
          },
        });

        // Recalculate capacity
        const remainingAvailable = await tx.parkingSlot.count({
          where: { facilityId: facility.id, operationalStatus: 'AVAILABLE' },
        });

        await tx.parkingFacility.update({
          where: { id: facility.id },
          data: { availableCapacity: remainingAvailable },
        });

        return {
          booking: newBooking,
          ticket,
          payment,
          assignedSlotNumber,
          remainingAvailable,
        };
      });

      // Broadcast real-time availability update
      sseService.broadcastToFacility(facility.id, 'availability_updated', {
        facilityId: facility.id,
        availableCapacity: result.remainingAvailable,
        slotId: result.booking.assignedSlotId,
        slotNumber: result.assignedSlotNumber,
        status: 'RESERVED',
      });

      // UPI deep link instruction if UPI selected
      let upiLink: string | undefined;
      if (data.paymentMethod === 'UPI_QR') {
        upiLink = PaymentService.generateUpiPaymentLink(
          facility.upiId || 'smartpark.pay@okhdfcbank',
          facility.name,
          pricing.totalAmount,
          bookingRef
        );
      }

      return res.status(201).json({
        success: true,
        message: 'Booking successfully confirmed!',
        data: {
          ...result.booking,
          ticket: result.ticket,
          payment: result.payment,
          assignedSlotNumber: result.assignedSlotNumber,
          facilityName: facility.name,
          facilityAddress: facility.address,
          facilityPhone: facility.contactPhone,
          facility: {
            id: facility.id,
            name: facility.name,
            address: facility.address,
            city: facility.city,
            latitude: facility.latitude,
            longitude: facility.longitude,
            entranceLatitude: facility.entranceLatitude,
            entranceLongitude: facility.entranceLongitude,
            contactPhone: facility.contactPhone,
          },
          upiLink,
        },
      });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ success: false, message: err.errors[0].message });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
  }

  public static async getUserBookings(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const bookings = await prisma.booking.findMany({
        where: { userId },
        include: {
          facility: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
              latitude: true,
              longitude: true,
              entranceLatitude: true,
              entranceLongitude: true,
              contactPhone: true,
              images: { take: 1 },
            },
          },
          assignedSlot: { select: { slotNumber: true, floorLevel: true } },
          ticket: true,
          payments: true,
          reviews: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({ success: true, count: bookings.length, data: bookings });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async getBookingById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.id;
      const role = req.user!.role;

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: {
          facility: true,
          assignedSlot: true,
          ticket: true,
          payments: true,
          checkRecords: { include: { staff: { select: { id: true, name: true, role: true } } } },
          reviews: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });

      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }

      // Check access permission: user owns it OR user is provider/caretaker of that facility OR admin
      if (role === 'DRIVER' && booking.userId !== userId) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      return res.json({ success: true, data: booking });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async cancelBooking(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: { facility: true, assignedSlot: true },
      });

      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }

      if (booking.userId !== userId && req.user!.role !== 'ADMIN') {
        return res.status(403).json({ success: false, message: 'Unauthorized to cancel this booking.' });
      }

      if (booking.status === 'CHECKED_IN' || booking.status === 'COMPLETED') {
        return res.status(400).json({ success: false, message: 'Cannot cancel an active or completed booking.' });
      }

      if (booking.status === 'CANCELLED') {
        return res.status(400).json({ success: false, message: 'Booking is already cancelled.' });
      }

      // Release slot and mark booking cancelled
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({
          where: { id },
          data: { status: 'CANCELLED', paymentStatus: 'REFUNDED' },
        });

        if (booking.assignedSlotId) {
          await tx.parkingSlot.update({
            where: { id: booking.assignedSlotId },
            data: { operationalStatus: 'AVAILABLE', currentBookingId: null },
          });
        }

        // Recalculate available capacity
        const availableCount = await tx.parkingSlot.count({
          where: { facilityId: booking.facilityId, operationalStatus: 'AVAILABLE' },
        });

        await tx.parkingFacility.update({
          where: { id: booking.facilityId },
          data: { availableCapacity: availableCount },
        });

        // Mark ticket cancelled
        await tx.ticket.updateMany({
          where: { bookingId: id },
          data: { status: 'CANCELLED' },
        });
      });

      // Broadcast update
      sseService.broadcastToFacility(booking.facilityId, 'availability_updated', {
        facilityId: booking.facilityId,
        slotId: booking.assignedSlotId,
        status: 'AVAILABLE',
      });

      return res.json({ success: true, message: 'Booking cancelled and slot released.' });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}
