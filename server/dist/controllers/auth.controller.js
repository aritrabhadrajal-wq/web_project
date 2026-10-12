"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const env_js_1 = require("../config/env.js");
const registerSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name must be at least 2 characters'),
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
    phone: zod_1.z.string().optional(),
    role: zod_1.z.enum(['DRIVER', 'PARKING_OWNER', 'CARETAKER', 'ADMIN']).default('DRIVER'),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(1, 'Password is required'),
});
const vehicleSchema = zod_1.z.object({
    licensePlate: zod_1.z.string().min(3, 'License plate is required'),
    model: zod_1.z.string().optional(),
    vehicleType: zod_1.z.enum(['MOTORCYCLE', 'SCOOTER', 'CAR', 'SUV', 'VAN', 'TRUCK']),
    isDefault: zod_1.z.boolean().optional(),
});
class AuthController {
    static async register(req, res) {
        try {
            const data = registerSchema.parse(req.body);
            const existingUser = await db_js_1.default.user.findUnique({
                where: { email: data.email.toLowerCase() },
            });
            if (existingUser) {
                return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
            }
            const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
            const user = await db_js_1.default.user.create({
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
            const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, env_js_1.ENV.JWT_SECRET, { expiresIn: '7d' });
            return res.status(201).json({
                success: true,
                message: 'Account registered successfully',
                data: { user, token },
            });
        }
        catch (err) {
            if (err instanceof zod_1.z.ZodError) {
                return res.status(400).json({ success: false, message: err.errors[0].message });
            }
            return res.status(500).json({ success: false, message: err.message || 'Registration failed' });
        }
    }
    static async login(req, res) {
        try {
            const data = loginSchema.parse(req.body);
            const user = await db_js_1.default.user.findUnique({
                where: { email: data.email.toLowerCase() },
            });
            if (!user) {
                return res.status(401).json({ success: false, message: 'Invalid email or password.' });
            }
            if (user.status === 'SUSPENDED') {
                return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact support.' });
            }
            const isMatch = await bcryptjs_1.default.compare(data.password, user.password);
            if (!isMatch) {
                return res.status(401).json({ success: false, message: 'Invalid email or password.' });
            }
            const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, env_js_1.ENV.JWT_SECRET, { expiresIn: '7d' });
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
        }
        catch (err) {
            if (err instanceof zod_1.z.ZodError) {
                return res.status(400).json({ success: false, message: err.errors[0].message });
            }
            return res.status(500).json({ success: false, message: err.message || 'Login failed' });
        }
    }
    static async getProfile(req, res) {
        try {
            const userId = req.user.id;
            const user = await db_js_1.default.user.findUnique({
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
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    static async addVehicle(req, res) {
        try {
            const userId = req.user.id;
            const data = vehicleSchema.parse(req.body);
            const vehicle = await db_js_1.default.vehicle.create({
                data: {
                    userId,
                    licensePlate: data.licensePlate.toUpperCase().trim(),
                    model: data.model,
                    vehicleType: data.vehicleType,
                    isDefault: data.isDefault || false,
                },
            });
            return res.status(201).json({ success: true, message: 'Vehicle added successfully', data: vehicle });
        }
        catch (err) {
            if (err.code === 'P2002') {
                return res.status(400).json({ success: false, message: 'This vehicle plate is already registered.' });
            }
            return res.status(500).json({ success: false, message: err.message });
        }
    }
    static async deleteVehicle(req, res) {
        try {
            const userId = req.user.id;
            const { id } = req.params;
            const vehicle = await db_js_1.default.vehicle.findFirst({
                where: { id, userId },
            });
            if (!vehicle) {
                return res.status(404).json({ success: false, message: 'Vehicle not found.' });
            }
            await db_js_1.default.vehicle.delete({ where: { id } });
            return res.json({ success: true, message: 'Vehicle deleted successfully' });
        }
        catch (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
    }
}
exports.AuthController = AuthController;
