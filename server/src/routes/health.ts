import { Router, type Request, type Response } from 'express';
import { isMongoReady } from '../config/db';
import { isRedisReady, redisClient } from '../config/redis';

const healthRouter = Router();

healthRouter.get('/', async (_req: Request, res: Response) => {
  const mongoOk = isMongoReady();

  let redisOk = isRedisReady();
  if (redisOk) {
    try {
      const pong = await redisClient.ping();
      redisOk = pong === 'PONG';
    } catch {
      redisOk = false;
    }
  }

  const healthy = mongoOk && redisOk;

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    status: healthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      mongodb: mongoOk ? 'connected' : 'disconnected',
      redis: redisOk ? 'connected' : 'disconnected',
    },
  });
});

export default healthRouter;

