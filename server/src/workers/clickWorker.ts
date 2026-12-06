import { type Job, Worker } from 'bullmq';
import { ClickEvent } from '../models/ClickEvent';
import { Link } from '../models/Link';
import {
  CLICK_QUEUE_NAME,
  type ClickEventJobData,
  getBullMqConnectionOptions,
} from '../queues/clickQueue';
import { parseUserAgent } from '../utils/userAgent';

let clickWorker: Worker<ClickEventJobData> | null = null;

export async function processClickJob(job: Job<ClickEventJobData>): Promise<void> {
  const { linkId, userId, visitorId, referrer, userAgent, clickedAt } = job.data;
  const { browser, os, device } = parseUserAgent(userAgent);

  await ClickEvent.create({
    linkId,
    userId,
    visitorId,
    referrer,
    browser,
    os,
    device,
    clickedAt: new Date(clickedAt),
  });

  await Link.updateOne({ _id: linkId }, { $inc: { clicks: 1 } });
}

export function startClickWorker(): Worker<ClickEventJobData> {
  if (clickWorker) {
    return clickWorker;
  }

  clickWorker = new Worker<ClickEventJobData>(CLICK_QUEUE_NAME, processClickJob, {
    connection: getBullMqConnectionOptions(true),
    concurrency: 10,
  });

  clickWorker.on('failed', (job, err) => {
    console.error(
      `[ClickWorker] Job ${job?.id ?? 'unknown'} failed (attempt ${job?.attemptsMade ?? 0}):`,
      err.message
    );
  });

  clickWorker.on('error', (err) => {
    console.error('[ClickWorker] Worker error:', err.message);
  });

  console.log('[ClickWorker] Started');
  return clickWorker;
}

export async function closeClickWorker(): Promise<void> {
  if (clickWorker) {
    await clickWorker.close();
    clickWorker = null;
    console.log('[ClickWorker] Closed cleanly');
  }
}

