import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/db.js';
import { ENV } from '../config/env.js';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  role: z.enum(['DRIVER', 'PARKING_OWNER', 'CARETAKER', 'ADMIN']).default('DRIVER'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const vehicleSchema = z.object({
  licensePlate: z.string().min(3, 'License plate is required'),
  model: z.string().optional(),
  vehicleType: z.enum(['MOTORCYCLE', 'SCOOTER', 'CAR', 'SUV', 'VAN', 'TRUCK']),
  isDefault: z.boolean().optional(),
});

export class AuthController {
  public static async register(req: Request, res: Response) {
    try {
      const data = registerSchema.parse(req.body);

      const existingUser = await prisma.user.findUnique({
        where: { email: data.email.toLowerCase() },
      });

      if (existingUser) {
        return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);

      const user = await prisma.user.create({
        data: {
          name: data.name,
          email: data.email.toLowerCase(),
          password: hashedPassword,
          phone: data.phone,
          role: data.role,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      // Sign JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        ENV.JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(201).json({
        success: true,
        message: 'Account registered successfully',
        data: { user, token },
      });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ success: false, message: err.errors[0].message });
      }
      return res.status(500).json({ success: false, message: err.message || 'Registration failed' });
    }
  }

  public static async login(req: Request, res: Response) {
    try {
      const data = loginSchema.parse(req.body);

      const user = await prisma.user.findUnique({
        where: { email: data.email.toLowerCase() },
      });

      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      if (user.status === 'SUSPENDED') {
        return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact support.' });
      }

      const isMatch = await bcrypt.compare(data.password, user.password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        ENV.JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        success: true,
        message: 'Logged in successfully',
        data: {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            status: user.status,
            createdAt: user.createdAt,
          },
        },
      });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ success: false, message: err.errors[0].message });
      }
      return res.status(500).json({ success: false, message: err.message || 'Login failed' });
    }
  }

  public static async getProfile(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          vehicles: true,
          _count: {
            select: {
              bookings: true,
              notifications: { where: { isRead: false } },
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found.' });
      }

      return res.json({ success: true, data: user });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async addVehicle(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const data = vehicleSchema.parse(req.body);

      const vehicle = await prisma.vehicle.create({
        data: {
          userId,
          licensePlate: data.licensePlate.toUpperCase().trim(),
          model: data.model,
          vehicleType: data.vehicleType,
          isDefault: data.isDefault || false,
        },
      });

      return res.status(201).json({ success: true, message: 'Vehicle added successfully', data: vehicle });
    } catch (err: any) {
      if (err.code === 'P2002') {
        return res.status(400).json({ success: false, message: 'This vehicle plate is already registered.' });
      }
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  public static async deleteVehicle(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const vehicle = await prisma.vehicle.findFirst({
        where: { id, userId },
      });

      if (!vehicle) {
        return res.status(404).json({ success: false, message: 'Vehicle not found.' });
      }

      await prisma.vehicle.delete({ where: { id } });
      return res.json({ success: true, message: 'Vehicle deleted successfully' });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}
