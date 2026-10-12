import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';

// Haversine formula to compute distance in km between 2 coordinate points
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round((R * c) * 10) / 10;
}

const createFacilitySchema = z.object({
  name: z.string().min(3),
  description: z.string().optional(),
  address: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  postalCode: z.string().optional(),
  latitude: z.number(),
  longitude: z.number(),
  contactPhone: z.string().min(8),
  operatingHours: z.string().default('24/7'),
  modelType: z.enum(['BAY_ASSIGNED', 'CAPACITY_BASED']).default('BAY_ASSIGNED'),
  totalCapacity: z.number().int().positive().default(20),
  coveredParking: z.boolean().default(true),
  amenities: z.string().default('CCTV,Security Guard,EV Charging,Lighting'),
  upiId: z.string().optional(),
  pricing: z.array(z.object({
    vehicleCategory: z.enum(['MOTORCYCLE', 'SCOOTER', 'CAR', 'SUV', 'VAN', 'TRUCK']),
    hourlyRate: z.number().positive(),
    dailyRate: z.number().positive(),
  })).optional(),
});

export class FacilityController {
  /**
   * Search and filter parking facilities
   */
  public static async searchFacilities(req: Request, res: Response) {
    try {
      const {
        q,
        lat,
        lng,
        radius = '50', // km
        vehicleType,
        minPrice,
        maxPrice,
        minRating,
        covered,
        amenities,
        sortBy = 'nearest', // nearest, price_asc, price_desc, rating_desc, slots_desc
      } = req.query;

      const userLat = lat ? parseFloat(lat as string) : undefined;
      const userLng = lng ? parseFloat(lng as string) : undefined;
      const maxDistKm = parseFloat(radius as string);

      // Fetch approved, open facilities
      const whereClause: any = {
        approvalStatus: 'APPROVED',
        facilityStatus: 'OPEN',
      };

      if (q && typeof q === 'string' && q.trim().length > 0) {
        const queryTerm = q.trim();
        whereClause.OR = [
          { name: { contains: queryTerm } },
          { address: { contains: queryTerm } },
          { city: { contains: queryTerm } },
          { state: { contains: queryTerm } },
        ];
      }

      if (covered !== undefined && covered !== '') {
        whereClause.coveredParking = covered === 'true';
      }

      const facilities = await prisma.parkingFacility.findMany({
        where: whereClause,
        include: {
          images: { orderBy: { displayOrder: 'asc' } },
          pricingRules: true,
          slots: { select: { id: true, slotNumber: true, vehicleCategory: true, operationalStatus: true } },
          reviews: { select: { rating: true } },
        },
      });

      // Transform & enrich with distance, average rating, filtered pricing
      let results = facilities.map(f => {
        // Average rating
        const totalReviews = f.reviews.length;
        const avgRating = totalReviews > 0
          ? Math.round((f.reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews) * 10) / 10
          : 4.8; // Seed/default friendly rating if brand new

        // Distance in km
        let distanceKm: number | null = null;
        if (userLat !== undefined && userLng !== undefined) {
          distanceKm = calculateDistanceKm(userLat, userLng, f.latitude, f.longitude);
        }

        // Live available slots calculation
        const availableSlotsCount = f.slots.filter(s => s.operationalStatus === 'AVAILABLE').length;
        const calculatedAvailable = f.modelType === 'BAY_ASSIGNED' ? availableSlotsCount : f.availableCapacity;

        // Base Car pricing or matching vehicle pricing
        const defaultRule = f.pricingRules.find(p => p.vehicleCategory === (vehicleType || 'CAR'))
          || f.pricingRules[0]
          || { hourlyRate: 50, dailyRate: 350 };

        return {
          id: f.id,
          name: f.name,
          description: f.description,
          address: f.address,
          city: f.city,
          state: f.state,
          latitude: f.latitude,
          longitude: f.longitude,
          entranceLatitude: f.entranceLatitude,
          entranceLongitude: f.entranceLongitude,
          contactPhone: f.contactPhone,
          operatingHours: f.operatingHours,
          modelType: f.modelType,
          totalCapacity: f.totalCapacity,
          availableCapacity: calculatedAvailable,
          coveredParking: f.coveredParking,
          amenities: f.amenities.split(',').map(a => a.trim()),
          images: f.images,
          pricingRules: f.pricingRules,
          hourlyRate: defaultRule.hourlyRate,
          dailyRate: defaultRule.dailyRate,
          rating: avgRating,
          reviewCount: totalReviews,
          distanceKm,
        };
      });

      // Apply post-filters
      if (userLat !== undefined && userLng !== undefined && !isNaN(maxDistKm)) {
        results = results.filter(f => f.distanceKm !== null && f.distanceKm <= maxDistKm);
      }

      if (minPrice) {
        results = results.filter(f => f.hourlyRate >= parseFloat(minPrice as string));
      }

      if (maxPrice) {
        results = results.filter(f => f.hourlyRate <= parseFloat(maxPrice as string));
      }

      if (minRating) {
        results = results.filter(f => f.rating >= parseFloat(minRating as string));
      }

      if (amenities && typeof amenities === 'string') {
        const requiredAmenities = amenities.split(',').map(a => a.trim().toLowerCase());
        results = results.filter(f =>
          requiredAmenities.every(reqA =>
            f.amenities.some(a => a.toLowerCase().includes(reqA))
          )
        );
      }

      // Sorting
      results.sort((a, b) => {
        if (sortBy === 'nearest') {
          if (a.distanceKm === null) return 1;
          if (b.distanceKm === null) return -1;
          return a.distanceKm - b.distanceKm;
        }
        if (sortBy === 'price_asc') return a.hourlyRate - b.hourlyRate;
        if (sortBy === 'price_desc') return b.hourlyRate - a.hourlyRate;
        if (sortBy === 'rating_desc') return b.rating - a.rating;
        if (sortBy === 'slots_desc') return b.availableCapacity - a.availableCapacity;
        return 0;
      });

      return res.json({
        success: true,
        count: results.length,
        data: results,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  /**
   * Get single facility by ID
   */
  public static async getFacilityById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const facility = await prisma.parkingFacility.findUnique({
        where: { id },
        include: {
          owner: { select: { id: true, name: true, phone: true } },
          images: { orderBy: { displayOrder: 'asc' } },
          pricingRules: true,
          slots: {
            orderBy: { slotNumber: 'asc' },
            select: {
              id: true,
              slotNumber: true,
              vehicleCategory: true,
              operationalStatus: true,
              floorLevel: true,
            },
          },
          reviews: {
            where: { moderationStatus: 'APPROVED' },
            include: { user: { select: { id: true, name: true } } },
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!facility) {
        return res.status(404).json({ success: false, message: 'Parking facility not found.' });
      }

      const totalReviews = facility.reviews.length;
      const avgRating = totalReviews > 0
        ? Math.round((facility.reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews) * 10) / 10
        : 4.8;

      const availableSlotsCount = facility.slots.filter(s => s.operationalStatus === 'AVAILABLE').length;
      const occupiedSlotsCount = facility.slots.filter(s => s.operationalStatus === 'OCCUPIED').length;
      const reservedSlotsCount = facility.slots.filter(s => s.operationalStatus === 'RESERVED').length;
      const maintenanceSlotsCount = facility.slots.filter(s => s.operationalStatus === 'MAINTENANCE').length;

      return res.json({
        success: true,
        data: {
          ...facility,
          amenitiesList: facility.amenities.split(',').map(a => a.trim()),
          avgRating,
          reviewCount: totalReviews,
          slotsSummary: {
            available: facility.modelType === 'BAY_ASSIGNED' ? availableSlotsCount : facility.availableCapacity,
            occupied: occupiedSlotsCount,
            reserved: reservedSlotsCount,
            maintenance: maintenanceSlotsCount,
            total: facility.totalCapacity,
          },
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  /**
   * Create new parking facility (for providers/admins)
   */
  public static async createFacility(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const data = createFacilitySchema.parse(req.body);

      const facility = await prisma.parkingFacility.create({
        data: {
          ownerId: userId,
          name: data.name,
          description: data.description,
          address: data.address,
          city: data.city,
          state: data.state,
          postalCode: data.postalCode,
          latitude: data.latitude,
          longitude: data.longitude,
          contactPhone: data.contactPhone,
          operatingHours: data.operatingHours,
          modelType: data.modelType,
          totalCapacity: data.totalCapacity,
          availableCapacity: data.totalCapacity,
          coveredParking: data.coveredParking,
          amenities: data.amenities,
          upiId: data.upiId || 'smartpark.pay@okhdfcbank',
          // Default pricing rules if supplied
          pricingRules: data.pricing ? {
            create: data.pricing.map(p => ({
              vehicleCategory: p.vehicleCategory,
              hourlyRate: p.hourlyRate,
              dailyRate: p.dailyRate,
            })),
          } : {
            create: [
              { vehicleCategory: 'CAR', hourlyRate: 40, dailyRate: 300 },
              { vehicleCategory: 'MOTORCYCLE', hourlyRate: 20, dailyRate: 150 },
              { vehicleCategory: 'SUV', hourlyRate: 50, dailyRate: 400 },
            ],
          },
        },
      });

      // If BAY_ASSIGNED, generate initial slots
      if (data.modelType === 'BAY_ASSIGNED') {
        const slotsToCreate = [];
        for (let i = 1; i <= Math.min(data.totalCapacity, 30); i++) {
          const num = i < 10 ? `0${i}` : `${i}`;
          slotsToCreate.push({
            facilityId: facility.id,
            slotNumber: `A${num}`,
            vehicleCategory: i <= 5 ? 'MOTORCYCLE' : i <= 25 ? 'CAR' : 'SUV',
            operationalStatus: 'AVAILABLE',
            floorLevel: 'G',
          });
        }
        await prisma.parkingSlot.createMany({ data: slotsToCreate });
      }

      return res.status(201).json({
        success: true,
        message: 'Parking facility created successfully',
        data: facility,
      });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ success: false, message: err.errors[0].message });
      }
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  /**
   * Update parking facility
   */
  public static async updateFacility(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      const { id } = req.params;

      const facility = await prisma.parkingFacility.findUnique({ where: { id } });
      if (!facility) {
        return res.status(404).json({ success: false, message: 'Facility not found.' });
      }

      // Security Check: Only the owner or ADMIN can update
      if (userRole !== 'ADMIN' && facility.ownerId !== userId) {
        return res.status(403).json({ success: false, message: 'You do not have permission to modify this facility.' });
      }

      const updated = await prisma.parkingFacility.update({
        where: { id },
        data: req.body,
      });

      return res.json({ success: true, message: 'Facility updated successfully', data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}
