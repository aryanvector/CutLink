import { Router, type NextFunction, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { createHttpError } from '../middleware/errorHandler';
import { publicLinkRateLimiter } from '../middleware/rateLimiter';
import { type ILink, Link } from '../models/Link';
import { aggregateClickAnalytics, getSinceDate } from '../utils/analyticsQueries';
import { invalidateLinkCache } from '../utils/linkCache';
import { generateShortCode } from '../utils/shortCode';
import { assertSafeDestinationHost, validateDestinationUrl } from '../utils/urlValidator';

const linksRouter = Router();

const MAX_SHORTCODE_RETRIES = 5;
const normalizedBaseUrl = env.BASE_URL.replace(/\/+$/, '');

const destinationUrlSchema = z
  .string()
  .trim()
  .min(1, 'Destination URL is required')
  .max(2048, 'URL must be at most 2048 characters')
  .superRefine((val, ctx) => {
    const result = validateDestinationUrl(val);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.reason,
      });
    }
  })
  .transform((val) => {
    const result = validateDestinationUrl(val);
    return result.valid ? result.url : val;
  });

const futureDateSchema = z.coerce
  .date()
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid expiration date')
  .refine((date) => date.getTime() > Date.now(), 'Expiration date must be in the future');

const createLinkSchema = z.object({
  originalUrl: destinationUrlSchema,
  customAlias: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9_-]{3,32}$/,
      'Custom alias must be 3-32 characters and contain only letters, numbers, hyphens, or underscores'
    )
    .optional(),
  expiresAt: futureDateSchema.optional(),
});

const updateLinkSchema = z
  .object({
    originalUrl: destinationUrlSchema.optional(),
    status: z.enum(['active', 'inactive']).optional(),
    expiresAt: z.union([futureDateSchema, z.null()]).optional(),
  })
  .refine(
    (data) =>
      data.originalUrl !== undefined ||
      data.status !== undefined ||
      data.expiresAt !== undefined,
    { message: 'At least one field (originalUrl, status, expiresAt) must be provided' }
  );

const listLinksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(['active', 'inactive']).optional(),
});

const linkAnalyticsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

function formatLink(link: ILink) {
  return {
    id: link.id,
    userId: link.userId ? link.userId.toString() : null,
    originalUrl: link.originalUrl,
    shortCode: link.shortCode,
    shortUrl: `${normalizedBaseUrl}/${link.shortCode}`,
    clicks: link.clicks,
    status: link.status,
    expiresAt: link.expiresAt ?? null,
    createdAt: link.createdAt,
    updatedAt: link.updatedAt,
  };
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  );
}

async function findOwnedLink(id: string | string[], userId: string): Promise<ILink> {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid link ID');
  }

  const link = await Link.findById(id);
  if (!link) {
    throw createHttpError(404, 'Link not found');
  }

  if (!link.userId || link.userId.toString() !== userId) {
    throw createHttpError(403, 'You do not have permission to access this link');
  }

  return link;
}

linksRouter.post(
  '/',
  optionalAuth,
  publicLinkRateLimiter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { originalUrl, customAlias, expiresAt } = createLinkSchema.parse(req.body);
    await assertSafeDestinationHost(originalUrl);
    const userId = req.user?.id ?? null;

    if (customAlias) {
      const exists = await Link.exists({ shortCode: customAlias });
      if (exists) {
        next(createHttpError(409, 'Custom alias is already in use'));
        return;
      }

      try {
        const link = await Link.create({
          userId,
          originalUrl,
          shortCode: customAlias,
          expiresAt: expiresAt ?? null,
        });

        res.status(201).json({
          success: true,
          data: { link: formatLink(link) },
        });
        return;
      } catch (err) {
        if (isDuplicateKeyError(err)) {
          next(createHttpError(409, 'Custom alias is already in use'));
          return;
        }
        throw err;
      }
    }

    for (let attempt = 0; attempt < MAX_SHORTCODE_RETRIES; attempt++) {
      const shortCode = generateShortCode();
      try {
        const link = await Link.create({
          userId,
          originalUrl,
          shortCode,
          expiresAt: expiresAt ?? null,
        });

        res.status(201).json({
          success: true,
          data: { link: formatLink(link) },
        });
        return;
      } catch (err) {
        if (isDuplicateKeyError(err)) {
          continue;
        }
        throw err;
      }
    }

    next(createHttpError(500, 'Failed to generate a unique short code, please try again'));
  } catch (err) {
    next(err);
  }
});

linksRouter.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, status } = listLinksQuerySchema.parse(req.query);
    const filter = {
      userId: req.user!.id,
      ...(status ? { status } : {}),
    };

    const [links, total] = await Promise.all([
      Link.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Link.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        links: links.map(formatLink),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

linksRouter.get('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const link = await findOwnedLink(req.params.id, req.user!.id);
    res.status(200).json({
      success: true,
      data: { link: formatLink(link) },
    });
  } catch (err) {
    next(err);
  }
});

linksRouter.get(
  '/:id/analytics',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const link = await findOwnedLink(req.params.id, req.user!.id);
      const { days } = linkAnalyticsQuerySchema.parse(req.query);
      const since = getSinceDate(days);

      const analytics = await aggregateClickAnalytics({
        linkId: link._id,
        clickedAt: { $gte: since },
      });

      res.status(200).json({
        success: true,
        data: {
          days,
          link: formatLink(link),
          ...analytics,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

linksRouter.patch('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updates = updateLinkSchema.parse(req.body);
    const link = await findOwnedLink(req.params.id, req.user!.id);

    if (updates.originalUrl !== undefined) {
      await assertSafeDestinationHost(updates.originalUrl);
      link.originalUrl = updates.originalUrl;
    }
    if (updates.status !== undefined) {
      link.status = updates.status;
    }
    if (updates.expiresAt !== undefined) {
      link.expiresAt = updates.expiresAt;
    }

    await link.save();
    await invalidateLinkCache(link.shortCode);

    res.status(200).json({
      success: true,
      data: { link: formatLink(link) },
    });
  } catch (err) {
    next(err);
  }
});

linksRouter.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const link = await findOwnedLink(req.params.id, req.user!.id);
    await link.deleteOne();
    await invalidateLinkCache(link.shortCode);

    res.status(200).json({
      success: true,
      data: { message: 'Link deleted successfully' },
    });
  } catch (err) {
    next(err);
  }
});

export default linksRouter;
