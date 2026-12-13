import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.routes.js';
import { authenticate, requireAdmin } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'converge-api' });
  });

  app.use('/api/auth', authRouter);

  // Temporary protected placeholders until events & bookings TDD cycles
  app.get('/api/events', authenticate, (_req, res) => {
    res.status(200).json({ events: [] });
  });

  app.post('/api/events', authenticate, requireAdmin, (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented' } });
  });

  app.use(errorHandler);

  return app;
}
