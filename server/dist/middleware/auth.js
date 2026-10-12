"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.optionalAuthenticateUser = exports.authenticateUser = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_js_1 = require("../config/env.js");
const db_js_1 = __importDefault(require("../config/db.js"));
const authenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
        }
        const token = authHeader.split(' ')[1];
        const decoded = jsonwebtoken_1.default.verify(token, env_js_1.ENV.JWT_SECRET);
        // Verify user is still active in database
        const user = await db_js_1.default.user.findUnique({
            where: { id: decoded.id },
            select: { id: true, email: true, role: true, name: true, status: true },
        });
        if (!user) {
            return res.status(401).json({ success: false, message: 'User account not found.' });
        }
        if (user.status === 'SUSPENDED') {
            return res.status(403).json({ success: false, message: 'Your account has been suspended. Please contact support.' });
        }
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.name,
        };
        next();
    }
    catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
        }
        return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
    }
};
exports.authenticateUser = authenticateUser;
const optionalAuthenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            const decoded = jsonwebtoken_1.default.verify(token, env_js_1.ENV.JWT_SECRET);
            const user = await db_js_1.default.user.findUnique({
                where: { id: decoded.id },
                select: { id: true, email: true, role: true, name: true, status: true },
            });
            if (user && user.status !== 'SUSPENDED') {
                req.user = { id: user.id, email: user.email, role: user.role, name: user.name };
            }
        }
    }
    catch {
        // Ignore invalid optional tokens
    }
    next();
};
exports.optionalAuthenticateUser = optionalAuthenticateUser;
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Authentication required.' });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Requires one of roles: ${allowedRoles.join(', ')}. Current role: ${req.user.role}`,
            });
        }
        next();
    };
};
exports.requireRole = requireRole;
