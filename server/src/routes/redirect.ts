import { randomUUID } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { env } from '../config/env';
import { createHttpError } from '../middleware/errorHandler';
import { Link } from '../models/Link';
import { enqueueClickEvent } from '../queues/clickQueue';
import { getCachedLink, invalidateLinkCache, setCachedLink } from '../utils/linkCache';
import { extractReferrerHost } from '../utils/userAgent';

const redirectRouter = Router();

const SHORT_CODE_REGEX = /^[a-zA-Z0-9_-]{3,32}$/;
const VISITOR_COOKIE_NAME = 'cutlink_vid';
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

function resolveVisitorId(req: Request, res: Response): string {
  const existing = req.cookies?.[VISITOR_COOKIE_NAME];
  if (typeof existing === 'string' && existing.length >= 8 && existing.length <= 64) {
    return existing;
  }

  const visitorId = randomUUID();
  res.cookie(VISITOR_COOKIE_NAME, visitorId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: ONE_YEAR_MS,
    path: '/',
  });
  return visitorId;
}

function trackClickAsync(
  req: Request,
  res: Response,
  linkId: string,
  userId: string | null
): void {
  const visitorId = resolveVisitorId(req, res);
  const referrer = extractReferrerHost(req.get('referer'));
  const userAgent = req.get('user-agent') || '';

  void enqueueClickEvent({
    linkId,
    userId,
    visitorId,
    referrer,
    userAgent,
    clickedAt: new Date().toISOString(),
  });
}

redirectRouter.get(
  '/:shortCode',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { shortCode } = req.params;
      if (typeof shortCode !== 'string' || !SHORT_CODE_REGEX.test(shortCode)) {
        next(createHttpError(404, 'Short link not found'));
        return;
      }

      const cached = await getCachedLink(shortCode);
      if (cached) {
        if (cached.expiresAt && new Date(cached.expiresAt).getTime() <= Date.now()) {
          await invalidateLinkCache(shortCode);
          next(createHttpError(404, 'Short link has expired'));
          return;
        }

        trackClickAsync(req, res, cached.linkId, cached.userId);
        res.redirect(302, cached.originalUrl);
        return;
      }

      const link = await Link.findOne({ shortCode });
      if (!link) {
        next(createHttpError(404, 'Short link not found'));
        return;
      }

      if (link.status !== 'active') {
        next(createHttpError(404, 'Short link is inactive'));
        return;
      }

      if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) {
        next(createHttpError(404, 'Short link has expired'));
        return;
      }

      const linkId = link.id;
      const userId = link.userId ? link.userId.toString() : null;

      await setCachedLink(shortCode, linkId, userId, link.originalUrl, link.expiresAt);
      trackClickAsync(req, res, linkId, userId);
      res.redirect(302, link.originalUrl);
    } catch (err) {
      next(err);
    }
  }
);

export default redirectRouter;
