"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CheckInOutController = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const pricing_service_js_1 = require("../services/pricing.service.js");
const payment_service_js_1 = require("../services/payment.service.js");
const sse_service_js_1 = require("../services/sse.service.js");
const checkInSchema = zod_1.z.object({
    identifier: zod_1.z.string().min(3), // QR token, ticket number, or bookingRef
    remarks: zod_1.z.string().optional(),
});
const checkOutSchema = zod_1.z.object({
    identifier: zod_1.z.string().min(3),
    remarks: zod_1.z.string().optional(),
    collectedAmount: zod_1.z.number().optional(),
});
class CheckInOutController {
    /**
     * Search / Verify ticket before check-in or checkout
     */
    static async verifyTicket(req, res) {
        try {
            const { identifier } = req.query;
            if (!identifier || typeof identifier !== 'string') {
                return res.status(400).json({ success: false, message: 'Please provide a ticket number, QR token, or booking reference.' });
            }
            const trimmed = identifier.trim();
            // Find by ticket number, qrToken, or bookingRef
            const booking = await db_js_1.default.booking.findFirst({
                where: {
                    OR: [
                        { bookingRef: trimmed },
                        { ticket: { ticketNumber: trimmed } },
                        { ticket: { qrToken: trimmed } },
                    ],
                },
                include: {
                    facility: true,
                    assignedSlot: true,
                    ticket: true,
                    user: { select: { id: true, name: true, phone: true } },
                    payments: true,
                },
            });
            if (!booking) {
                return res.status(404).json({ success: false, message: 'No booking or ticket found matching the provided details.' });
            }
            // Check authorization: caretaker/owner must belong to this facility or admin
            const staffUser = req.user;
            if (staffUser.role !== 'ADMIN') {
                if (staffUser.role === 'PARKING_OWNER' && booking.facility.ownerId !== staffUser.id) {
                    return res.status(403).json({ success: false, message: 'Unauthorized. This ticket belongs to another facility.' });
                }
                if (staffUser.role === 'CARETAKER') {
                    const isAssigned = await db_js_1.default.user.findFirst({
                        where: { id: staffUser.id, caretakerAt: { some: { id: booking.facilityId } } },
                    });
                    if (!isAssigned && booking.facility.ownerId !== staffUser.id) {
                        return res.status(403).json({ success: false, message: 'Unauthorized. You are not assigned to this facility.' });
                    }
                }
            }
            return res.json({ success: true, data: booking });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    /**
     * Perform atomic Check-In
     */
    static async checkIn(req, res) {
        try {
            const staffId = req.user.id;
            const data = checkInSchema.parse(req.body);
            const identifier = data.remarks?.length ? data.identifier.trim() : data.identifier.trim();
            // Find booking
            const booking = await db_js_1.default.booking.findFirst({
                where: {
                    OR: [
                        { bookingRef: identifier },
                        { ticket: { ticketNumber: identifier } },
                        { ticket: { qrToken: identifier } },
                    ],
                },
                include: {
                    facility: { include: { pricingRules: true } },
                    assignedSlot: true,
                    ticket: true,
                },
            });
            if (!booking) {
                return res.status(404).json({ success: false, message: 'Booking not found.' });
            }
            // Validation
            if (booking.status === 'CHECKED_IN') {
                return res.status(400).json({
                    success: false,
                    message: `Vehicle already checked in at ${booking.actualCheckInTime?.toLocaleTimeString()}`,
                    alreadyCheckedIn: true,
                    booking,
                });
            }
            if (booking.status === 'COMPLETED') {
                return res.status(400).json({ success: false, message: 'This booking has already completed and checked out.' });
            }
            if (booking.status === 'CANCELLED') {
                return res.status(400).json({ success: false, message: 'This booking was cancelled and cannot be used.' });
            }
            const now = new Date();
            // Atomic Transaction:
            // 1. Update Booking status to CHECKED_IN and record actualCheckInTime
            // 2. Mark assigned slot OCCUPIED
            // 3. Create CheckInOutRecord
            // 4. Create AvailabilityEvent & AuditLog
            // 5. Recalculate facility available capacity
            const updatedData = await db_js_1.default.$transaction(async (tx) => {
                const updatedBooking = await tx.booking.update({
                    where: { id: booking.id },
                    data: {
                        status: 'CHECKED_IN',
                        actualCheckInTime: now,
                    },
                });
                if (booking.assignedSlotId) {
                    await tx.parkingSlot.update({
                        where: { id: booking.assignedSlotId },
                        data: { operationalStatus: 'OCCUPIED' },
                    });
                    // Availability event
                    await tx.availabilityEvent.create({
                        data: {
                            facilityId: booking.facilityId,
                            slotId: booking.assignedSlotId,
                            previousStatus: 'RESERVED',
                            newStatus: 'OCCUPIED',
                            source: 'CHECK_IN',
                        },
                    });
                }
                // Check-in staff record
                const checkRecord = await tx.checkInOutRecord.create({
                    data: {
                        bookingId: booking.id,
                        eventType: 'CHECK_IN',
                        timestamp: now,
                        authorizedStaffId: staffId,
                        remarks: data.remarks || 'Check-in verified via SmartPark Staff Terminal',
                    },
                });
                // Audit Log
                await tx.auditLog.create({
                    data: {
                        actorId: staffId,
                        action: 'CHECK_IN_PERFORMED',
                        targetType: 'BOOKING',
                        targetId: booking.id,
                        details: JSON.stringify({
                            bookingRef: booking.bookingRef,
                            ticketNumber: booking.ticket?.ticketNumber,
                            slot: booking.assignedSlot?.slotNumber,
                            timestamp: now,
                        }),
                    },
                });
                // Recalculate available capacity
                const remainingAvailable = await tx.parkingSlot.count({
                    where: { facilityId: booking.facilityId, operationalStatus: 'AVAILABLE' },
                });
                await tx.parkingFacility.update({
                    where: { id: booking.facilityId },
                    data: { availableCapacity: remainingAvailable },
                });
                // Notification for driver
                await tx.notification.create({
                    data: {
                        userId: booking.userId,
                        title: 'Vehicle Checked In',
                        message: `Welcome! Your vehicle has been checked in at ${booking.facility.name}. Assigned Space: ${booking.assignedSlot?.slotNumber || 'General Bay'}.`,
                        type: 'CHECK_IN',
                    },
                });
                return { updatedBooking, checkRecord, remainingAvailable };
            });
            // Real-time broadcast
            sse_service_js_1.sseService.broadcastToFacility(booking.facilityId, 'checkin_completed', {
                facilityId: booking.facilityId,
                bookingId: booking.id,
                bookingRef: booking.bookingRef,
                slotId: booking.assignedSlotId,
                slotNumber: booking.assignedSlot?.slotNumber,
                checkInTime: now.toISOString(),
                availableCapacity: updatedData.remainingAvailable,
            });
            sse_service_js_1.sseService.sendToUser(booking.userId, 'booking_status_updated', {
                bookingId: booking.id,
                status: 'CHECKED_IN',
                checkInTime: now.toISOString(),
            });
            return res.json({
                success: true,
                message: `Check-in confirmed for ${booking.vehiclePlate || 'Vehicle'}. Space: ${booking.assignedSlot?.slotNumber || 'General Area'}.`,
                data: {
                    booking: updatedData.updatedBooking,
                    assignedSlot: booking.assignedSlot,
                    checkInTime: now,
                    staffId,
                },
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    /**
     * Perform atomic Checkout
     */
    static async checkOut(req, res) {
        try {
            const staffId = req.user.id;
            const data = checkOutSchema.parse(req.body);
            const identifier = data.identifier.trim();
            const booking = await db_js_1.default.booking.findFirst({
                where: {
                    OR: [
                        { bookingRef: identifier },
                        { ticket: { ticketNumber: identifier } },
                        { ticket: { qrToken: identifier } },
                    ],
                },
                include: {
                    facility: { include: { pricingRules: true } },
                    assignedSlot: true,
                    ticket: true,
                    payments: true,
                },
            });
            if (!booking) {
                return res.status(404).json({ success: false, message: 'Booking not found.' });
            }
            if (booking.status === 'COMPLETED') {
                return res.status(400).json({
                    success: false,
                    message: 'Vehicle has already completed checkout.',
                    booking,
                });
            }
            const now = new Date();
            const startTime = booking.actualCheckInTime || booking.startTime;
            const rule = booking.facility.pricingRules.find(r => r.vehicleCategory === booking.vehicleType)
                || booking.facility.pricingRules[0]
                || { hourlyRate: 50, dailyRate: 350, gracePeriodMinutes: 15, overtimeRatePerHour: 75 };
            // Calculate final charges including overtime beyond expected end time
            const finalPricing = pricing_service_js_1.PricingService.calculateFinalCharges(rule.hourlyRate, rule.dailyRate, startTime, booking.expectedEndTime, now, rule.gracePeriodMinutes || 15, rule.overtimeRatePerHour || rule.hourlyRate * 1.5);
            const alreadyPaid = booking.payments
                .filter(p => p.paymentStatus === 'SUCCESS')
                .reduce((sum, p) => sum + p.amount, 0);
            const outstandingBalance = Math.max(0, finalPricing.totalAmount - alreadyPaid);
            // Perform atomic transaction
            const checkoutResult = await db_js_1.default.$transaction(async (tx) => {
                // Record additional payment if collected at checkout
                if (outstandingBalance > 0 || data.collectedAmount) {
                    const receiptNumber = payment_service_js_1.PaymentService.generateReceiptNumber();
                    await tx.payment.create({
                        data: {
                            bookingId: booking.id,
                            amount: outstandingBalance,
                            currency: 'INR',
                            paymentMethod: 'CASH',
                            paymentStatus: 'SUCCESS',
                            receiptNumber,
                        },
                    });
                }
                // Update booking status to COMPLETED
                const completedBooking = await tx.booking.update({
                    where: { id: booking.id },
                    data: {
                        status: 'COMPLETED',
                        actualCheckOutTime: now,
                        totalAmount: finalPricing.totalAmount,
                        paymentStatus: 'COMPLETED',
                    },
                });
                // Determine if slot should be returned to AVAILABLE
                // (Ensure it is not reserved by another imminent reservation or in MAINTENANCE)
                if (booking.assignedSlotId) {
                    const currentSlot = await tx.parkingSlot.findUnique({
                        where: { id: booking.assignedSlotId },
                    });
                    if (currentSlot && currentSlot.operationalStatus !== 'MAINTENANCE') {
                        // Check if there is another upcoming confirmed booking for this slot
                        const upcomingBooking = await tx.booking.findFirst({
                            where: {
                                assignedSlotId: booking.assignedSlotId,
                                status: 'CONFIRMED',
                                startTime: { lte: new Date(Date.now() + 60 * 60 * 1000) }, // within next hour
                            },
                        });
                        const nextStatus = upcomingBooking ? 'RESERVED' : 'AVAILABLE';
                        await tx.parkingSlot.update({
                            where: { id: booking.assignedSlotId },
                            data: {
                                operationalStatus: nextStatus,
                                currentBookingId: upcomingBooking ? upcomingBooking.id : null,
                            },
                        });
                        await tx.availabilityEvent.create({
                            data: {
                                facilityId: booking.facilityId,
                                slotId: booking.assignedSlotId,
                                previousStatus: 'OCCUPIED',
                                newStatus: nextStatus,
                                source: 'CHECK_OUT',
                            },
                        });
                    }
                }
                else {
                    // Model B: Capacity based increment
                    await tx.parkingFacility.update({
                        where: { id: booking.facilityId },
                        data: { availableCapacity: { increment: 1 } },
                    });
                }
                // Record Staff CheckOut event
                const checkRecord = await tx.checkInOutRecord.create({
                    data: {
                        bookingId: booking.id,
                        eventType: 'CHECK_OUT',
                        timestamp: now,
                        authorizedStaffId: staffId,
                        remarks: data.remarks || `Checkout completed. Total: ₹${finalPricing.totalAmount}`,
                    },
                });
                // Recalculate authoritative available capacity
                const remainingAvailable = await tx.parkingSlot.count({
                    where: { facilityId: booking.facilityId, operationalStatus: 'AVAILABLE' },
                });
                await tx.parkingFacility.update({
                    where: { id: booking.facilityId },
                    data: { availableCapacity: remainingAvailable },
                });
                // In-app Notification for Driver
                await tx.notification.create({
                    data: {
                        userId: booking.userId,
                        title: 'Parking Completed',
                        message: `Thank you for parking at ${booking.facility.name}. Your checkout receipt is ready. Total charged: ₹${finalPricing.totalAmount}.`,
                        type: 'CHECK_OUT',
                    },
                });
                // Update ticket status
                await tx.ticket.updateMany({
                    where: { bookingId: booking.id },
                    data: { status: 'USED' },
                });
                return { completedBooking, checkRecord, remainingAvailable };
            });
            // Real-time broadcast
            sse_service_js_1.sseService.broadcastToFacility(booking.facilityId, 'checkout_completed', {
                facilityId: booking.facilityId,
                bookingId: booking.id,
                bookingRef: booking.bookingRef,
                slotId: booking.assignedSlotId,
                slotNumber: booking.assignedSlot?.slotNumber,
                checkOutTime: now.toISOString(),
                availableCapacity: checkoutResult.remainingAvailable,
            });
            sse_service_js_1.sseService.sendToUser(booking.userId, 'booking_status_updated', {
                bookingId: booking.id,
                status: 'COMPLETED',
                checkOutTime: now.toISOString(),
            });
            return res.json({
                success: true,
                message: `Checkout successful for ${booking.bookingRef}. Slot released.`,
                data: {
                    booking: checkoutResult.completedBooking,
                    finalPricing,
                    outstandingBalance,
                    checkOutTime: now,
                },
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
}
exports.CheckInOutController = CheckInOutController;
