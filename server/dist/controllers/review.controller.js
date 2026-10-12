"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewController = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const createReviewSchema = zod_1.z.object({
    facilityId: zod_1.z.string().uuid(),
    bookingId: zod_1.z.string().uuid(),
    rating: zod_1.z.number().int().min(1).max(5),
    comment: zod_1.z.string().min(3, 'Review comment must be at least 3 characters'),
});
class ReviewController {
    static async createReview(req, res) {
        try {
            const userId = req.user.id;
            const data = createReviewSchema.parse(req.body);
            // Verify booking eligibility: user must own booking, must be COMPLETED, and facility must match
            const booking = await db_js_1.default.booking.findFirst({
                where: {
                    id: data.bookingId,
                    userId,
                    facilityId: data.facilityId,
                    status: 'COMPLETED',
                },
            });
            if (!booking) {
                return res.status(403).json({
                    success: false,
                    message: 'Only drivers with completed bookings at this facility can leave a verified review.',
                });
            }
            // Check duplicate review
            const existingReview = await db_js_1.default.review.findUnique({
                where: {
                    userId_bookingId: {
                        userId,
                        bookingId: data.bookingId,
                    },
                },
            });
            if (existingReview) {
                return res.status(400).json({
                    success: false,
                    message: 'You have already submitted a review for this booking.',
                });
            }
            const review = await db_js_1.default.review.create({
                data: {
                    userId,
                    facilityId: data.facilityId,
                    bookingId: data.bookingId,
                    rating: data.rating,
                    comment: data.comment,
                    moderationStatus: 'APPROVED',
                },
                include: {
                    user: { select: { name: true } },
                },
            });
            return res.status(201).json({
                success: true,
                message: 'Thank you! Your verified review has been published.',
                data: review,
            });
        }
        catch (err) {
            if (err instanceof zod_1.z.ZodError) {
                return res.status(400).json({ success: false, message: err.errors[0].message });
            }
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    static async getFacilityReviews(req, res) {
        try {
            const { facilityId } = req.params;
            const reviews = await db_js_1.default.review.findMany({
                where: { facilityId, moderationStatus: 'APPROVED' },
                include: { user: { select: { id: true, name: true } } },
                orderBy: { createdAt: 'desc' },
            });
            return res.json({ success: true, count: reviews.length, data: reviews });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
}
exports.ReviewController = ReviewController;
