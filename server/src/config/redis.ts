import { createClient } from 'redis';
import { env } from './env';

export const redisClient = createClient({
  url: env.REDIS_URL,
  socket: {
    connectTimeout: 5000,
    reconnectStrategy: (retries: number) => {
      if (retries >= 3) {
        return new Error('Redis connection failed after 3 retries');
      }
      return Math.min((retries + 1) * 200, 1000);
    },
  },
});

redisClient.on('error', (err: Error & { code?: string }) => {
  console.error('[Redis] Client error:', err.message || err.code || err.name);
});

export async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('[Redis] Connected');
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient.isOpen) {
    try {
      await redisClient.quit();
      console.log('[Redis] Disconnected cleanly');
    } catch {
      await redisClient.disconnect();
    }
  }
}

export function isRedisReady(): boolean {
  return redisClient.isReady;
}

