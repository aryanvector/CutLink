import { Router, type NextFunction, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { ClickEvent } from '../models/ClickEvent';
import { Link } from '../models/Link';
import { aggregateClickAnalytics, getSinceDate } from '../utils/analyticsQueries';

const analyticsRouter = Router();
const normalizedBaseUrl = env.BASE_URL.replace(/\/+$/, '');

const daysQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

const topLinksQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const recentQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

analyticsRouter.use(requireAuth);

analyticsRouter.get(
  '/overview',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { days } = daysQuerySchema.parse(req.query);
      const userObjectId = new mongoose.Types.ObjectId(req.user!.id);
      const since = getSinceDate(days);

      const [analytics, totalLinks, activeLinks] = await Promise.all([
        aggregateClickAnalytics({
          userId: userObjectId,
          clickedAt: { $gte: since },
        }),
        Link.countDocuments({ userId: req.user!.id }),
        Link.countDocuments({ userId: req.user!.id, status: 'active' }),
      ]);

      res.status(200).json({
        success: true,
        data: {
          days,
          totalLinks,
          activeLinks,
          ...analytics,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

analyticsRouter.get(
  '/top-links',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { days, limit } = topLinksQuerySchema.parse(req.query);
      const userObjectId = new mongoose.Types.ObjectId(req.user!.id);
      const since = getSinceDate(days);

      const topLinks = await ClickEvent.aggregate([
        {
          $match: {
            userId: userObjectId,
            clickedAt: { $gte: since },
          },
        },
        {
          $group: {
            _id: '$linkId',
            totalClicks: { $sum: 1 },
            visitors: { $addToSet: '$visitorId' },
          },
        },
        {
          $project: {
            _id: 0,
            linkId: '$_id',
            totalClicks: 1,
            uniqueVisitors: { $size: '$visitors' },
          },
        },
        { $sort: { totalClicks: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: 'links',
            localField: 'linkId',
            foreignField: '_id',
            as: 'link',
          },
        },
        { $unwind: '$link' },
        {
          $project: {
            linkId: { $toString: '$linkId' },
            shortCode: '$link.shortCode',
            shortUrl: { $concat: [normalizedBaseUrl, '/', '$link.shortCode'] },
            originalUrl: '$link.originalUrl',
            status: '$link.status',
            totalClicks: 1,
            uniqueVisitors: 1,
          },
        },
      ]);

      res.status(200).json({
        success: true,
        data: {
          days,
          links: topLinks,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

analyticsRouter.get(
  '/recent',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { limit } = recentQuerySchema.parse(req.query);

      const events = await ClickEvent.find({ userId: req.user!.id })
        .sort({ clickedAt: -1 })
        .limit(limit)
        .populate('linkId', 'shortCode originalUrl');

      const formatted = events.map((event) => {
        const populatedLink = event.linkId as unknown as
          | { _id: mongoose.Types.ObjectId; shortCode: string; originalUrl: string }
          | null;

        return {
          id: event.id,
          linkId: populatedLink?._id?.toString() ?? event.linkId?.toString(),
          shortCode: populatedLink?.shortCode ?? null,
          originalUrl: populatedLink?.originalUrl ?? null,
          visitorId: event.visitorId,
          referrer: event.referrer,
          browser: event.browser,
          os: event.os,
          device: event.device,
          clickedAt: event.clickedAt,
        };
      });

      res.status(200).json({
        success: true,
        data: {
          events: formatted,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default analyticsRouter;

