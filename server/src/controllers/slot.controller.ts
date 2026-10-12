import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { sseService } from '../services/sse.service.js';

const updateSlotSchema = z.object({
  operationalStatus: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']),
});

const createSlotSchema = z.object({
  slotNumber: z.string().min(1),
  vehicleCategory: z.enum(['MOTORCYCLE', 'SCOOTER', 'CAR', 'SUV', 'VAN', 'TRUCK']).default('CAR'),
  floorLevel: z.string().default('G'),
});

export class SlotController {
  public static async getFacilitySlots(req: Request, res: Response) {
    try {
      const { facilityId } = req.params;
      const slots = await prisma.parkingSlot.findMany({
        where: { facilityId },
        orderBy: [{ floorLevel: 'asc' }, { slotNumber: 'asc' }],
      });

      return res.json({ success: true, count: slots.length, data: slots });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async updateSlotStatus(req: Request, res: Response) {
    try {
      const { slotId } = req.params;
      const data = updateSlotSchema.parse(req.body);

      const slot = await prisma.parkingSlot.findUnique({
        where: { id: slotId },
        include: { facility: true },
      });

      if (!slot) {
        return res.status(404).json({ success: false, message: 'Slot not found.' });
      }

      // Check authorization
      const userId = req.user!.id;
      const userRole = req.user!.role;
      if (userRole !== 'ADMIN' && slot.facility.ownerId !== userId) {
        // If caretaker, check caretaker relation
        const isCaretaker = await prisma.user.findFirst({
          where: { id: userId, caretakerAt: { some: { id: slot.facilityId } } },
        });
        if (!isCaretaker) {
          return res.status(403).json({ success: false, message: 'Unauthorized to modify this slot.' });
        }
      }

      const prevStatus = slot.operationalStatus;
      const updatedSlot = await prisma.parkingSlot.update({
        where: { id: slotId },
        data: { operationalStatus: data.operationalStatus },
      });

      // Recalculate available capacity
      const availableCount = await prisma.parkingSlot.count({
        where: { facilityId: slot.facilityId, operationalStatus: 'AVAILABLE' },
      });

      await prisma.parkingFacility.update({
        where: { id: slot.facilityId },
        data: { availableCapacity: availableCount },
      });

      // Record availability event
      await prisma.availabilityEvent.create({
        data: {
          facilityId: slot.facilityId,
          slotId: slot.id,
          previousStatus: prevStatus,
          newStatus: data.operationalStatus,
          source: 'CARETAKER_OVERRIDE',
        },
      });

      // Broadcast update via SSE
      sseService.broadcastToFacility(slot.facilityId, 'slot_status_changed', {
        facilityId: slot.facilityId,
        slotId: slot.id,
        slotNumber: slot.slotNumber,
        newStatus: data.operationalStatus,
        availableCapacity: availableCount,
      });

      return res.json({ success: true, message: 'Slot updated successfully', data: updatedSlot });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async createSlot(req: Request, res: Response) {
    try {
      const { facilityId } = req.params;
      const data = createSlotSchema.parse(req.body);

      const facility = await prisma.parkingFacility.findUnique({ where: { id: facilityId } });
      if (!facility) {
        return res.status(404).json({ success: false, message: 'Facility not found.' });
      }

      const newSlot = await prisma.parkingSlot.create({
        data: {
          facilityId,
          slotNumber: data.slotNumber,
          vehicleCategory: data.vehicleCategory,
          floorLevel: data.floorLevel,
          operationalStatus: 'AVAILABLE',
        },
      });

      // Update total & available capacity
      const totalCount = await prisma.parkingSlot.count({ where: { facilityId } });
      const availableCount = await prisma.parkingSlot.count({
        where: { facilityId, operationalStatus: 'AVAILABLE' },
      });

      await prisma.parkingFacility.update({
        where: { id: facilityId },
        data: { totalCapacity: totalCount, availableCapacity: availableCount },
      });

      return res.status(201).json({ success: true, message: 'Slot created', data: newSlot });
    } catch (err: any) {
      if (err.code === 'P2002') {
        return res.status(400).json({ success: false, message: 'Slot number already exists in this facility.' });
      }
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}
