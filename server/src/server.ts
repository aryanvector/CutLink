import type { Server } from 'node:http';
import app from './app';
import { connectMongo, disconnectMongo } from './config/db';
import { env } from './config/env';
import { connectRedis, disconnectRedis } from './config/redis';
import { closeClickQueue } from './queues/clickQueue';
import { closeClickWorker, startClickWorker } from './workers/clickWorker';

let server: Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[Server] Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => (err ? reject(err) : resolve()));
      });
      console.log('[Server] HTTP server closed');
    }

    await Promise.allSettled([
      closeClickWorker(),
      closeClickQueue(),
      disconnectMongo(),
      disconnectRedis(),
    ]);
    console.log('[Server] Shutdown complete');
    process.exit(0);
  } catch (err) {
    console.error('[Server] Error during shutdown:', err);
    process.exit(1);
  }
}

async function start(): Promise<void> {
  try {
    await connectMongo();
    await connectRedis();
    startClickWorker();

    server = app.listen(env.PORT, () => {
      console.log(`[Server] CutLink listening on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err);
    await Promise.allSettled([
      closeClickWorker(),
      closeClickQueue(),
      disconnectMongo(),
      disconnectRedis(),
    ]);
    process.exit(1);
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void start();

