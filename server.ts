import 'dotenv/config';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';

import { connectDatabase } from './backend/config/db.ts';
import { errorHandler } from './backend/middleware/auth.ts';
import { PUBLIC_UPLOAD_DIR } from './backend/middleware/upload.ts';

import authRoutes from './backend/routes/authRoutes.ts';
import serviceRoutes from './backend/routes/serviceRoutes.ts';
import providerRoutes from './backend/routes/providerRoutes.ts';
import bookingRoutes from './backend/routes/bookingRoutes.ts';
import verificationRoutes from './backend/routes/verificationRoutes.ts';
import reviewRoutes from './backend/routes/reviewRoutes.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';
import miscRoutes from './backend/routes/miscRoutes.ts';

async function startServer() {
  await connectDatabase();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // Trust proxy for accurate rate limiting and secure cookie handling behind reverse proxies
  app.set('trust proxy', 1);

  // Helmet security headers (disable frameguard & CSP for iframe preview & Vite compatibility)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Explicit CORS configuration without wildcard '*' on authenticated endpoints
  const configuredOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          origin === process.env.APP_URL ||
          configuredOrigins.includes(origin) ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:') ||
          origin.endsWith('.run.app')
        ) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS policy'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // General API rate limiting
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please slow down.' },
  });
  app.use('/api', apiLimiter);

  // Serve ONLY public uploaded images (profile photos & portfolio images).
  // Private verification documents are NEVER exposed statically.
  app.use('/uploads/public', express.static(PUBLIC_UPLOAD_DIR, { maxAge: '7d' }));

  // Mount REST API routes
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', service: 'LocalConnect API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/providers', providerRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', miscRoutes);

  // 404 handler for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found.' });
  });

  // Centralized error handler
  app.use(errorHandler);

  // Mount Vite middleware in development or serve built SPA in production
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LocalConnect server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LocalConnect server:', err);
  process.exit(1);
});
