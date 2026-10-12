"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_js_1 = require("../controllers/auth.controller.js");
const facility_controller_js_1 = require("../controllers/facility.controller.js");
const slot_controller_js_1 = require("../controllers/slot.controller.js");
const booking_controller_js_1 = require("../controllers/booking.controller.js");
const checkinout_controller_js_1 = require("../controllers/checkinout.controller.js");
const review_controller_js_1 = require("../controllers/review.controller.js");
const dashboard_controller_js_1 = require("../controllers/dashboard.controller.js");
const auth_js_1 = require("../middleware/auth.js");
const router = (0, express_1.Router)();
// --- Auth Routes ---
router.post('/auth/register', auth_controller_js_1.AuthController.register);
router.post('/auth/login', auth_controller_js_1.AuthController.login);
router.get('/auth/profile', auth_js_1.authenticateUser, auth_controller_js_1.AuthController.getProfile);
router.post('/auth/vehicles', auth_js_1.authenticateUser, auth_controller_js_1.AuthController.addVehicle);
router.delete('/auth/vehicles/:id', auth_js_1.authenticateUser, auth_controller_js_1.AuthController.deleteVehicle);
// --- Parking Discovery & Facility Routes ---
router.get('/parking', auth_js_1.optionalAuthenticateUser, facility_controller_js_1.FacilityController.searchFacilities);
router.get('/parking/:id', auth_js_1.optionalAuthenticateUser, facility_controller_js_1.FacilityController.getFacilityById);
router.post('/parking', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('PARKING_OWNER', 'ADMIN'), facility_controller_js_1.FacilityController.createFacility);
router.put('/parking/:id', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('PARKING_OWNER', 'ADMIN'), facility_controller_js_1.FacilityController.updateFacility);
// --- Slot Management Routes ---
router.get('/parking/:facilityId/slots', slot_controller_js_1.SlotController.getFacilitySlots);
router.post('/parking/:facilityId/slots', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('PARKING_OWNER', 'ADMIN'), slot_controller_js_1.SlotController.createSlot);
router.patch('/parking/slots/:slotId/status', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('PARKING_OWNER', 'CARETAKER', 'ADMIN'), slot_controller_js_1.SlotController.updateSlotStatus);
// --- Booking Routes ---
router.post('/bookings', auth_js_1.authenticateUser, booking_controller_js_1.BookingController.createBooking);
router.get('/bookings', auth_js_1.authenticateUser, booking_controller_js_1.BookingController.getUserBookings);
router.get('/bookings/:id', auth_js_1.authenticateUser, booking_controller_js_1.BookingController.getBookingById);
router.delete('/bookings/:id', auth_js_1.authenticateUser, booking_controller_js_1.BookingController.cancelBooking);
// --- Check-in & Check-out Operations ---
router.get('/check-in/verify', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('CARETAKER', 'PARKING_OWNER', 'ADMIN'), checkinout_controller_js_1.CheckInOutController.verifyTicket);
router.post('/check-in', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('CARETAKER', 'PARKING_OWNER', 'ADMIN'), checkinout_controller_js_1.CheckInOutController.checkIn);
router.post('/check-out', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('CARETAKER', 'PARKING_OWNER', 'ADMIN'), checkinout_controller_js_1.CheckInOutController.checkOut);
// --- Reviews ---
router.post('/reviews', auth_js_1.authenticateUser, review_controller_js_1.ReviewController.createReview);
router.get('/parking/:facilityId/reviews', review_controller_js_1.ReviewController.getFacilityReviews);
// --- Dashboards ---
router.get('/driver/overview', auth_js_1.authenticateUser, dashboard_controller_js_1.DashboardController.getDriverOverview);
router.get('/provider/overview', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('PARKING_OWNER', 'ADMIN'), dashboard_controller_js_1.DashboardController.getProviderOverview);
router.get('/provider/export-csv', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('PARKING_OWNER', 'ADMIN'), dashboard_controller_js_1.DashboardController.exportProviderReportCsv);
router.get('/caretaker/overview', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('CARETAKER', 'PARKING_OWNER', 'ADMIN'), dashboard_controller_js_1.DashboardController.getCaretakerOverview);
router.get('/admin/overview', auth_js_1.authenticateUser, (0, auth_js_1.requireRole)('ADMIN'), dashboard_controller_js_1.DashboardController.getAdminOverview);
exports.default = router;
