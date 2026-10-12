import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';

const createReviewSchema = z.object({
  facilityId: z.string().uuid(),
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3, 'Review comment must be at least 3 characters'),
});

export class ReviewController {
  public static async createReview(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const data = createReviewSchema.parse(req.body);

      // Verify booking eligibility: user must own booking, must be COMPLETED, and facility must match
      const booking = await prisma.booking.findFirst({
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
      const existingReview = await prisma.review.findUnique({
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

      const review = await prisma.review.create({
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
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ success: false, message: err.errors[0].message });
      }
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async getFacilityReviews(req: Request, res: Response) {
    try {
      const { facilityId } = req.params;
      const reviews = await prisma.review.findMany({
        where: { facilityId, moderationStatus: 'APPROVED' },
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({ success: true, count: reviews.length, data: reviews });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}
