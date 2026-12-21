import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import issueRoutes from './routes/issueRoutes.js';
import sprintRoutes from './routes/sprintRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
    })
  );
  app.use(express.json({ limit: '100kb' }));

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    const readyStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({
      success: true,
      data: {
        status: 'healthy',
        dbState: readyStates[mongoose.connection.readyState] || 'unknown',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/sprints', sprintRoutes);
  app.use('/api/issues', issueRoutes);

  app.use('/api', notFoundHandler);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, '../../../client/dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use(errorHandler);

  return app;
}
