"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardController = void 0;
const db_js_1 = __importDefault(require("../config/db.js"));
class DashboardController {
    /**
     * Driver dashboard overview
     */
    static async getDriverOverview(req, res) {
        try {
            const userId = req.user.id;
            const activeBookings = await db_js_1.default.booking.findMany({
                where: {
                    userId,
                    status: { in: ['CONFIRMED', 'CHECKED_IN'] },
                },
                include: {
                    facility: true,
                    assignedSlot: true,
                    ticket: true,
                    payments: true,
                },
                orderBy: { startTime: 'asc' },
            });
            const pastBookings = await db_js_1.default.booking.findMany({
                where: {
                    userId,
                    status: { in: ['COMPLETED', 'CANCELLED'] },
                },
                include: {
                    facility: true,
                    assignedSlot: true,
                    ticket: true,
                    payments: true,
                    reviews: true,
                },
                orderBy: { createdAt: 'desc' },
                take: 10,
            });
            const vehicles = await db_js_1.default.vehicle.findMany({
                where: { userId },
            });
            const notifications = await db_js_1.default.notification.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                take: 15,
            });
            return res.json({
                success: true,
                data: {
                    activeBookings,
                    pastBookings,
                    vehicles,
                    notifications,
                    stats: {
                        activeCount: activeBookings.length,
                        completedCount: pastBookings.filter(b => b.status === 'COMPLETED').length,
                        vehicleCount: vehicles.length,
                    },
                },
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    /**
     * Provider / Parking Owner dashboard overview
     */
    static async getProviderOverview(req, res) {
        try {
            const userId = req.user.id;
            // Get facilities owned by this provider
            const facilities = await db_js_1.default.parkingFacility.findMany({
                where: { ownerId: userId },
                include: {
                    slots: true,
                    pricingRules: true,
                    images: { take: 1 },
                    _count: {
                        select: { bookings: true, reviews: true },
                    },
                },
            });
            const facilityIds = facilities.map(f => f.id);
            // Total slots breakdown
            const allSlots = facilities.flatMap(f => f.slots);
            const totalSlots = allSlots.length;
            const availableSlots = allSlots.filter(s => s.operationalStatus === 'AVAILABLE').length;
            const occupiedSlots = allSlots.filter(s => s.operationalStatus === 'OCCUPIED').length;
            const reservedSlots = allSlots.filter(s => s.operationalStatus === 'RESERVED').length;
            const maintenanceSlots = allSlots.filter(s => s.operationalStatus === 'MAINTENANCE').length;
            // Today's boundaries
            const startOfToday = new Date();
            startOfToday.setHours(0, 0, 0, 0);
            // Bookings for these facilities
            const activeBookings = await db_js_1.default.booking.findMany({
                where: {
                    facilityId: { in: facilityIds },
                    status: { in: ['CONFIRMED', 'CHECKED_IN'] },
                },
                include: {
                    facility: { select: { name: true } },
                    assignedSlot: true,
                    ticket: true,
                    user: { select: { name: true, phone: true } },
                },
                orderBy: { startTime: 'desc' },
            });
            const todayCheckIns = await db_js_1.default.checkInOutRecord.count({
                where: {
                    eventType: 'CHECK_IN',
                    timestamp: { gte: startOfToday },
                    booking: { facilityId: { in: facilityIds } },
                },
            });
            const todayCheckOuts = await db_js_1.default.checkInOutRecord.count({
                where: {
                    eventType: 'CHECK_OUT',
                    timestamp: { gte: startOfToday },
                    booking: { facilityId: { in: facilityIds } },
                },
            });
            // Today's Revenue
            const todayPayments = await db_js_1.default.payment.findMany({
                where: {
                    paymentStatus: 'SUCCESS',
                    paidAt: { gte: startOfToday },
                    booking: { facilityId: { in: facilityIds } },
                },
                select: { amount: true },
            });
            const todayRevenue = todayPayments.reduce((sum, p) => sum + p.amount, 0);
            // All-time Revenue
            const allPayments = await db_js_1.default.payment.findMany({
                where: {
                    paymentStatus: 'SUCCESS',
                    booking: { facilityId: { in: facilityIds } },
                },
                select: { amount: true },
            });
            const totalRevenue = allPayments.reduce((sum, p) => sum + p.amount, 0);
            return res.json({
                success: true,
                data: {
                    facilities,
                    activeBookings,
                    stats: {
                        facilityCount: facilities.length,
                        totalSlots,
                        availableSlots,
                        occupiedSlots,
                        reservedSlots,
                        maintenanceSlots,
                        todayCheckIns,
                        todayCheckOuts,
                        todayRevenue,
                        totalRevenue,
                        currentVehiclesInside: occupiedSlots,
                    },
                },
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    /**
     * Caretaker operational terminal overview
     */
    static async getCaretakerOverview(req, res) {
        try {
            const staffUser = req.user;
            // Find facilities this user owns or is assigned as caretaker
            let facilities = await db_js_1.default.parkingFacility.findMany({
                where: {
                    OR: [
                        { ownerId: staffUser.id },
                        { caretakers: { some: { id: staffUser.id } } },
                    ],
                },
                include: {
                    slots: true,
                },
            });
            // If none explicitly linked (dev demo caretaker), include all open facilities
            if (facilities.length === 0 && (staffUser.role === 'CARETAKER' || staffUser.role === 'ADMIN')) {
                facilities = await db_js_1.default.parkingFacility.findMany({
                    take: 3,
                    include: { slots: true },
                });
            }
            const facilityIds = facilities.map(f => f.id);
            // Expected arrivals today (status CONFIRMED)
            const expectedArrivals = await db_js_1.default.booking.findMany({
                where: {
                    facilityId: { in: facilityIds },
                    status: 'CONFIRMED',
                },
                include: {
                    facility: { select: { id: true, name: true } },
                    assignedSlot: true,
                    ticket: true,
                    user: { select: { id: true, name: true, phone: true } },
                },
                orderBy: { startTime: 'asc' },
            });
            // Currently parked vehicles (status CHECKED_IN)
            const currentlyParked = await db_js_1.default.booking.findMany({
                where: {
                    facilityId: { in: facilityIds },
                    status: 'CHECKED_IN',
                },
                include: {
                    facility: { select: { id: true, name: true } },
                    assignedSlot: true,
                    ticket: true,
                    user: { select: { id: true, name: true, phone: true } },
                },
                orderBy: { actualCheckInTime: 'asc' },
            });
            // Recent completed checkouts today
            const recentCompleted = await db_js_1.default.booking.findMany({
                where: {
                    facilityId: { in: facilityIds },
                    status: 'COMPLETED',
                },
                include: {
                    facility: { select: { id: true, name: true } },
                    assignedSlot: true,
                    ticket: true,
                    payments: true,
                },
                orderBy: { actualCheckOutTime: 'desc' },
                take: 10,
            });
            return res.json({
                success: true,
                data: {
                    facilities,
                    expectedArrivals,
                    currentlyParked,
                    recentCompleted,
                    stats: {
                        expectedCount: expectedArrivals.length,
                        currentlyParkedCount: currentlyParked.length,
                        completedTodayCount: recentCompleted.length,
                    },
                },
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    /**
     * Admin platform overview & management
     */
    static async getAdminOverview(req, res) {
        try {
            const [totalUsers, totalDrivers, totalProviders, totalFacilities, pendingFacilities, totalBookings, recentBookings, auditLogs, reviewsToModerate,] = await Promise.all([
                db_js_1.default.user.count(),
                db_js_1.default.user.count({ where: { role: 'DRIVER' } }),
                db_js_1.default.user.count({ where: { role: 'PARKING_OWNER' } }),
                db_js_1.default.parkingFacility.count(),
                db_js_1.default.parkingFacility.count({ where: { approvalStatus: 'PENDING' } }),
                db_js_1.default.booking.count(),
                db_js_1.default.booking.findMany({
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    include: {
                        facility: { select: { name: true } },
                        user: { select: { name: true, email: true } },
                    },
                }),
                db_js_1.default.auditLog.findMany({
                    take: 15,
                    orderBy: { createdAt: 'desc' },
                    include: { actor: { select: { name: true, email: true, role: true } } },
                }),
                db_js_1.default.review.findMany({
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    include: {
                        user: { select: { name: true } },
                        facility: { select: { name: true } },
                    },
                }),
            ]);
            const allPayments = await db_js_1.default.payment.findMany({
                where: { paymentStatus: 'SUCCESS' },
                select: { amount: true },
            });
            const grossPlatformVolume = allPayments.reduce((s, p) => s + p.amount, 0);
            return res.json({
                success: true,
                data: {
                    stats: {
                        totalUsers,
                        totalDrivers,
                        totalProviders,
                        totalFacilities,
                        pendingFacilities,
                        totalBookings,
                        grossPlatformVolume,
                    },
                    recentBookings,
                    auditLogs,
                    reviewsToModerate,
                },
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    /**
     * Export reports to CSV
     */
    static async exportProviderReportCsv(req, res) {
        try {
            const userId = req.user.id;
            const facilities = await db_js_1.default.parkingFacility.findMany({
                where: { ownerId: userId },
                select: { id: true },
            });
            const facilityIds = facilities.map(f => f.id);
            const bookings = await db_js_1.default.booking.findMany({
                where: { facilityId: { in: facilityIds } },
                include: {
                    facility: { select: { name: true } },
                    assignedSlot: { select: { slotNumber: true } },
                    ticket: { select: { ticketNumber: true } },
                    payments: true,
                },
                orderBy: { createdAt: 'desc' },
            });
            // Construct CSV
            let csv = 'BookingRef,TicketNumber,Facility,Slot,Status,VehicleType,StartTime,EndTime,TotalAmount,PaymentStatus,CreatedDate\n';
            bookings.forEach(b => {
                csv += `"${b.bookingRef}","${b.ticket?.ticketNumber || ''}","${b.facility.name}","${b.assignedSlot?.slotNumber || 'General'}","${b.status}","${b.vehicleType}","${b.startTime.toISOString()}","${b.expectedEndTime.toISOString()}",${b.totalAmount},"${b.paymentStatus}","${b.createdAt.toISOString()}"\n`;
            });
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename="smartpark_operations_report.csv"');
            return res.send(csv);
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
}
exports.DashboardController = DashboardController;
