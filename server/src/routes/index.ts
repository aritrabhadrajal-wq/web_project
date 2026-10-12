import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { FacilityController } from '../controllers/facility.controller.js';
import { SlotController } from '../controllers/slot.controller.js';
import { BookingController } from '../controllers/booking.controller.js';
import { CheckInOutController } from '../controllers/checkinout.controller.js';
import { ReviewController } from '../controllers/review.controller.js';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { authenticateUser, optionalAuthenticateUser, requireRole } from '../middleware/auth.js';

const router = Router();

// --- Auth Routes ---
router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);
router.get('/auth/profile', authenticateUser, AuthController.getProfile);
router.post('/auth/vehicles', authenticateUser, AuthController.addVehicle);
router.delete('/auth/vehicles/:id', authenticateUser, AuthController.deleteVehicle);

// --- Parking Discovery & Facility Routes ---
router.get('/parking', optionalAuthenticateUser, FacilityController.searchFacilities);
router.get('/parking/:id', optionalAuthenticateUser, FacilityController.getFacilityById);
router.post('/parking', authenticateUser, requireRole('PARKING_OWNER', 'ADMIN'), FacilityController.createFacility);
router.put('/parking/:id', authenticateUser, requireRole('PARKING_OWNER', 'ADMIN'), FacilityController.updateFacility);

// --- Slot Management Routes ---
router.get('/parking/:facilityId/slots', SlotController.getFacilitySlots);
router.post('/parking/:facilityId/slots', authenticateUser, requireRole('PARKING_OWNER', 'ADMIN'), SlotController.createSlot);
router.patch('/parking/slots/:slotId/status', authenticateUser, requireRole('PARKING_OWNER', 'CARETAKER', 'ADMIN'), SlotController.updateSlotStatus);

// --- Booking Routes ---
router.post('/bookings', authenticateUser, BookingController.createBooking);
router.get('/bookings', authenticateUser, BookingController.getUserBookings);
router.get('/bookings/:id', authenticateUser, BookingController.getBookingById);
router.delete('/bookings/:id', authenticateUser, BookingController.cancelBooking);

// --- Check-in & Check-out Operations ---
router.get('/check-in/verify', authenticateUser, requireRole('CARETAKER', 'PARKING_OWNER', 'ADMIN'), CheckInOutController.verifyTicket);
router.post('/check-in', authenticateUser, requireRole('CARETAKER', 'PARKING_OWNER', 'ADMIN'), CheckInOutController.checkIn);
router.post('/check-out', authenticateUser, requireRole('CARETAKER', 'PARKING_OWNER', 'ADMIN'), CheckInOutController.checkOut);

// --- Reviews ---
router.post('/reviews', authenticateUser, ReviewController.createReview);
router.get('/parking/:facilityId/reviews', ReviewController.getFacilityReviews);

// --- Dashboards ---
router.get('/driver/overview', authenticateUser, DashboardController.getDriverOverview);
router.get('/provider/overview', authenticateUser, requireRole('PARKING_OWNER', 'ADMIN'), DashboardController.getProviderOverview);
router.get('/provider/export-csv', authenticateUser, requireRole('PARKING_OWNER', 'ADMIN'), DashboardController.exportProviderReportCsv);
router.get('/caretaker/overview', authenticateUser, requireRole('CARETAKER', 'PARKING_OWNER', 'ADMIN'), DashboardController.getCaretakerOverview);
router.get('/admin/overview', authenticateUser, requireRole('ADMIN'), DashboardController.getAdminOverview);

export default router;
