import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import analyticsRouter from './routes/analytics';
import authRouter from './routes/auth';
import healthRouter from './routes/health';
import linksRouter from './routes/links';
import redirectRouter from './routes/redirect';

const app = express();

const corsOrigins =
  env.CORS_ORIGIN === '*'
    ? '*'
    : env.CORS_ORIGIN.split(',').map((origin) => origin.trim());

app.use(helmet());
app.use(
  cors({
    origin: corsOrigins,
    credentials: env.CORS_ORIGIN !== '*',
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/links', linksRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/', redirectRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

