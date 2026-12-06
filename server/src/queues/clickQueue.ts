import { type ConnectionOptions, Queue } from 'bullmq';
import { env } from '../config/env';

export const CLICK_QUEUE_NAME = 'cutlink-clicks';

export interface ClickEventJobData {
  linkId: string;
  userId: string | null;
  visitorId: string;
  referrer: string;
  userAgent: string;
  clickedAt: string;
}

export function getBullMqConnectionOptions(enableOfflineQueue = true): ConnectionOptions {
  const parsed = new URL(env.REDIS_URL);
  const dbPath = parsed.pathname.replace('/', '');
  const db = dbPath ? Number(dbPath) : 0;

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: Number.isNaN(db) ? 0 : db,
    ...(parsed.protocol === 'rediss:' ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
    enableOfflineQueue,
  };
}

export const clickQueue = new Queue<ClickEventJobData>(CLICK_QUEUE_NAME, {
  connection: getBullMqConnectionOptions(false),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

clickQueue.on('error', (err) => {
  console.warn('[ClickQueue] Redis error:', err.message);
});

export async function enqueueClickEvent(data: ClickEventJobData): Promise<void> {
  try {
    await clickQueue.add('record-click', data);
  } catch (err) {
    console.warn('[ClickQueue] Failed to enqueue click event:', (err as Error).message);
  }
}

export async function closeClickQueue(): Promise<void> {
  await clickQueue.close();
  console.log('[ClickQueue] Closed cleanly');
}

