import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { ENV } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sseService } from './services/sse.service.js';

const app = express();

// Ensure upload directory exists
if (!fs.existsSync(ENV.UPLOAD_DIR)) {
  fs.mkdirSync(ENV.UPLOAD_DIR, { recursive: true });
}

// Global Middlewares
app.use(cors({
  origin: true, // Allow frontend dev & preview origins
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploads statically
app.use('/uploads', express.static(ENV.UPLOAD_DIR));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'SmartPark API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: ENV.NODE_ENV,
  });
});

// Server-Sent Events (SSE) Stream
app.get('/sse/stream', (req, res) => {
  const clientId = `client_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const userId = req.query.userId as string | undefined;
  const facilityId = req.query.facilityId as string | undefined;

  const cleanup = sseService.registerClient(clientId, res, userId, facilityId);

  req.on('close', () => {
    cleanup();
  });
});

// REST API routes
app.use('/api', apiRouter);

// Centralized error handler
app.use(errorHandler);

const PORT = ENV.PORT;
app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`  SmartPark Server running on port ${PORT}`);
  console.log(`  Health: http://localhost:${PORT}/api/health`);
  console.log(`  SSE:    http://localhost:${PORT}/sse/stream`);
  console.log(`=========================================`);
});

export default app;
