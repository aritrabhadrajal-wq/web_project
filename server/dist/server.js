"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const fs_1 = __importDefault(require("fs"));
const env_js_1 = require("./config/env.js");
const index_js_1 = __importDefault(require("./routes/index.js"));
const errorHandler_js_1 = require("./middleware/errorHandler.js");
const sse_service_js_1 = require("./services/sse.service.js");
const app = (0, express_1.default)();
// Ensure upload directory exists
if (!fs_1.default.existsSync(env_js_1.ENV.UPLOAD_DIR)) {
    fs_1.default.mkdirSync(env_js_1.ENV.UPLOAD_DIR, { recursive: true });
}
// Global Middlewares
app.use((0, cors_1.default)({
    origin: true, // Allow frontend dev & preview origins
    credentials: true,
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Serve uploads statically
app.use('/uploads', express_1.default.static(env_js_1.ENV.UPLOAD_DIR));
// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        app: 'SmartPark API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        environment: env_js_1.ENV.NODE_ENV,
    });
});
// Server-Sent Events (SSE) Stream
app.get('/sse/stream', (req, res) => {
    const clientId = `client_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const userId = req.query.userId;
    const facilityId = req.query.facilityId;
    const cleanup = sse_service_js_1.sseService.registerClient(clientId, res, userId, facilityId);
    req.on('close', () => {
        cleanup();
    });
});
// REST API routes
app.use('/api', index_js_1.default);
// Centralized error handler
app.use(errorHandler_js_1.errorHandler);
const PORT = env_js_1.ENV.PORT;
app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`  SmartPark Server running on port ${PORT}`);
    console.log(`  Health: http://localhost:${PORT}/api/health`);
    console.log(`  SSE:    http://localhost:${PORT}/sse/stream`);
    console.log(`=========================================`);
});
exports.default = app;
