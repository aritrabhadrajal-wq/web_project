"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlotController = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const sse_service_js_1 = require("../services/sse.service.js");
const updateSlotSchema = zod_1.z.object({
    operationalStatus: zod_1.z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']),
});
const createSlotSchema = zod_1.z.object({
    slotNumber: zod_1.z.string().min(1),
    vehicleCategory: zod_1.z.enum(['MOTORCYCLE', 'SCOOTER', 'CAR', 'SUV', 'VAN', 'TRUCK']).default('CAR'),
    floorLevel: zod_1.z.string().default('G'),
});
class SlotController {
    static async getFacilitySlots(req, res) {
        try {
            const { facilityId } = req.params;
            const slots = await db_js_1.default.parkingSlot.findMany({
                where: { facilityId },
                orderBy: [{ floorLevel: 'asc' }, { slotNumber: 'asc' }],
            });
            return res.json({ success: true, count: slots.length, data: slots });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    static async updateSlotStatus(req, res) {
        try {
            const { slotId } = req.params;
            const data = updateSlotSchema.parse(req.body);
            const slot = await db_js_1.default.parkingSlot.findUnique({
                where: { id: slotId },
                include: { facility: true },
            });
            if (!slot) {
                return res.status(404).json({ success: false, message: 'Slot not found.' });
            }
            // Check authorization
            const userId = req.user.id;
            const userRole = req.user.role;
            if (userRole !== 'ADMIN' && slot.facility.ownerId !== userId) {
                // If caretaker, check caretaker relation
                const isCaretaker = await db_js_1.default.user.findFirst({
                    where: { id: userId, caretakerAt: { some: { id: slot.facilityId } } },
                });
                if (!isCaretaker) {
                    return res.status(403).json({ success: false, message: 'Unauthorized to modify this slot.' });
                }
            }
            const prevStatus = slot.operationalStatus;
            const updatedSlot = await db_js_1.default.parkingSlot.update({
                where: { id: slotId },
                data: { operationalStatus: data.operationalStatus },
            });
            // Recalculate available capacity
            const availableCount = await db_js_1.default.parkingSlot.count({
                where: { facilityId: slot.facilityId, operationalStatus: 'AVAILABLE' },
            });
            await db_js_1.default.parkingFacility.update({
                where: { id: slot.facilityId },
                data: { availableCapacity: availableCount },
            });
            // Record availability event
            await db_js_1.default.availabilityEvent.create({
                data: {
                    facilityId: slot.facilityId,
                    slotId: slot.id,
                    previousStatus: prevStatus,
                    newStatus: data.operationalStatus,
                    source: 'CARETAKER_OVERRIDE',
                },
            });
            // Broadcast update via SSE
            sse_service_js_1.sseService.broadcastToFacility(slot.facilityId, 'slot_status_changed', {
                facilityId: slot.facilityId,
                slotId: slot.id,
                slotNumber: slot.slotNumber,
                newStatus: data.operationalStatus,
                availableCapacity: availableCount,
            });
            return res.json({ success: true, message: 'Slot updated successfully', data: updatedSlot });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    static async createSlot(req, res) {
        try {
            const { facilityId } = req.params;
            const data = createSlotSchema.parse(req.body);
            const facility = await db_js_1.default.parkingFacility.findUnique({ where: { id: facilityId } });
            if (!facility) {
                return res.status(404).json({ success: false, message: 'Facility not found.' });
            }
            const newSlot = await db_js_1.default.parkingSlot.create({
                data: {
                    facilityId,
                    slotNumber: data.slotNumber,
                    vehicleCategory: data.vehicleCategory,
                    floorLevel: data.floorLevel,
                    operationalStatus: 'AVAILABLE',
                },
            });
            // Update total & available capacity
            const totalCount = await db_js_1.default.parkingSlot.count({ where: { facilityId } });
            const availableCount = await db_js_1.default.parkingSlot.count({
                where: { facilityId, operationalStatus: 'AVAILABLE' },
            });
            await db_js_1.default.parkingFacility.update({
                where: { id: facilityId },
                data: { totalCapacity: totalCount, availableCapacity: availableCount },
            });
            return res.status(201).json({ success: true, message: 'Slot created', data: newSlot });
        }
        catch (err) {
            if (err.code === 'P2002') {
                return res.status(400).json({ success: false, message: 'Slot number already exists in this facility.' });
            }
            return res.status(500).json({ success: false, message: err.message });
        }
    }
}
exports.SlotController = SlotController;
