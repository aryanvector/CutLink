import { isRedisReady, redisClient } from '../config/redis';

const CACHE_PREFIX = 'cutlink:link:';
export const DEFAULT_CACHE_TTL_SECONDS = 3600; // 1 hour

export interface CachedLinkPayload {
  linkId: string;
  userId: string | null;
  originalUrl: string;
  expiresAt: string | null;
}

export function getLinkCacheKey(shortCode: string): string {
  return `${CACHE_PREFIX}${shortCode}`;
}

export function computeCacheTtlSeconds(expiresAt?: Date | null): number | null {
  if (!expiresAt) {
    return DEFAULT_CACHE_TTL_SECONDS;
  }

  const secondsUntilExpiry = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
  if (secondsUntilExpiry <= 0) {
    return null;
  }

  return Math.min(DEFAULT_CACHE_TTL_SECONDS, secondsUntilExpiry);
}

export async function getCachedLink(shortCode: string): Promise<CachedLinkPayload | null> {
  if (!isRedisReady()) {
    return null;
  }

  try {
    const raw = await redisClient.get(getLinkCacheKey(shortCode));
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<CachedLinkPayload>;
    if (
      typeof parsed.linkId !== 'string' ||
      (parsed.userId !== null && typeof parsed.userId !== 'string') ||
      typeof parsed.originalUrl !== 'string'
    ) {
      return null;
    }

    return {
      linkId: parsed.linkId,
      userId: parsed.userId ?? null,
      originalUrl: parsed.originalUrl,
      expiresAt: typeof parsed.expiresAt === 'string' ? parsed.expiresAt : null,
    };
  } catch (err) {
    console.warn('[Redis] Cache read failed, falling back to MongoDB:', (err as Error).message);
    return null;
  }
}

export async function setCachedLink(
  shortCode: string,
  linkId: string,
  userId: string | null,
  originalUrl: string,
  expiresAt?: Date | null
): Promise<void> {
  if (!isRedisReady()) {
    return;
  }

  const ttl = computeCacheTtlSeconds(expiresAt);
  if (ttl === null) {
    return;
  }

  const payload: CachedLinkPayload = {
    linkId,
    userId,
    originalUrl,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
  };

  try {
    await redisClient.set(getLinkCacheKey(shortCode), JSON.stringify(payload), { EX: ttl });
  } catch (err) {
    console.warn('[Redis] Cache write failed:', (err as Error).message);
  }
}

export async function invalidateLinkCache(shortCode: string): Promise<void> {
  if (!isRedisReady()) {
    return;
  }

  try {
    await redisClient.del(getLinkCacheKey(shortCode));
  } catch (err) {
    console.warn('[Redis] Cache invalidation failed:', (err as Error).message);
  }
}

