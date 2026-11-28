import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { envConfig } from './config/env.js';
import { isMongoConnected } from './config/db.js';
import { UPLOADS_DIR } from './middleware/uploadMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import itemRoutes from './routes/itemRoutes.js';
import claimRoutes from './routes/claimRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import userRoutes from './routes/userRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = envConfig.corsOrigin
    ? envConfig.corsOrigin.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true); // Same-host proxy origins supported; cookie CSRF verified in authMiddleware
      },
      credentials: true,
    })
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Uploaded item photos
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Serve vendor ES modules locally (Three.js & Chart.js) without external CDN fragility
  const localNodeModules = path.resolve(__dirname, '../node_modules');
  const backendNodeModules = path.resolve(__dirname, 'node_modules');
  const rootNodeModules = path.resolve(__dirname, '../../node_modules');

  const resolveVendor = (pkgPath) => {
    for (const base of [backendNodeModules, localNodeModules, rootNodeModules]) {
      const candidate = path.resolve(base, pkgPath);
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  };

  const threeDir = resolveVendor('three');
  if (threeDir) {
    app.use('/vendor/three', express.static(threeDir));
  }
  const chartDir = resolveVendor('chart.js');
  if (chartDir) {
    app.use('/vendor/chart.js', express.static(chartDir));
  }

  // Health & ZIP download endpoints
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'Sai University Campus Lost and Found Portal API',
      database: isMongoConnected() ? 'mongodb' : 'local-persistent-store',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/download-project', (_req, res) => {
    const zipCandidates = [
      path.resolve(__dirname, '../../campus-lost-found-portal.zip'),
      path.resolve(__dirname, '../campus-lost-found-portal.zip'),
    ];
    const zipPath = zipCandidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      return res.status(404).json({ success: false, message: 'Project archive is being prepared.' });
    }
    res.download(zipPath, 'campus-lost-found-portal.zip');
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/claims', claimRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/notifications', notificationRoutes);

  // Serve Vanilla HTML/CSS/JS Frontend
  const frontendDir = path.resolve(__dirname, '../frontend');
  app.use(express.static(frontendDir));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
