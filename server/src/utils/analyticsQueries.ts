import { ClickEvent } from '../models/ClickEvent';

export interface AnalyticsSummary {
  totalClicks: number;
  uniqueVisitors: number;
  clicksOverTime: Array<{ date: string; clicks: number }>;
  referrers: Array<{ referrer: string; clicks: number }>;
  devices: Array<{ device: string; clicks: number }>;
  browsers: Array<{ browser: string; clicks: number }>;
  operatingSystems: Array<{ os: string; clicks: number }>;
}

export async function aggregateClickAnalytics(
  matchStage: Record<string, unknown>
): Promise<AnalyticsSummary> {
  const [result] = await ClickEvent.aggregate([
    { $match: matchStage },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalClicks: { $sum: 1 },
              visitors: { $addToSet: '$visitorId' },
            },
          },
          {
            $project: {
              _id: 0,
              totalClicks: 1,
              uniqueVisitors: { $size: '$visitors' },
            },
          },
        ],
        clicksOverTime: [
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' } },
              clicks: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, date: '$_id', clicks: 1 } },
        ],
        referrers: [
          { $group: { _id: '$referrer', clicks: { $sum: 1 } } },
          { $sort: { clicks: -1 } },
          { $limit: 10 },
          { $project: { _id: 0, referrer: '$_id', clicks: 1 } },
        ],
        devices: [
          { $group: { _id: '$device', clicks: { $sum: 1 } } },
          { $sort: { clicks: -1 } },
          { $project: { _id: 0, device: '$_id', clicks: 1 } },
        ],
        browsers: [
          { $group: { _id: '$browser', clicks: { $sum: 1 } } },
          { $sort: { clicks: -1 } },
          { $limit: 10 },
          { $project: { _id: 0, browser: '$_id', clicks: 1 } },
        ],
        operatingSystems: [
          { $group: { _id: '$os', clicks: { $sum: 1 } } },
          { $sort: { clicks: -1 } },
          { $limit: 10 },
          { $project: { _id: 0, os: '$_id', clicks: 1 } },
        ],
      },
    },
  ]);

  const summary = result?.summary?.[0] ?? { totalClicks: 0, uniqueVisitors: 0 };

  return {
    totalClicks: summary.totalClicks,
    uniqueVisitors: summary.uniqueVisitors,
    clicksOverTime: result?.clicksOverTime ?? [],
    referrers: result?.referrers ?? [],
    devices: result?.devices ?? [],
    browsers: result?.browsers ?? [],
    operatingSystems: result?.operatingSystems ?? [],
  };
}

export function getSinceDate(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

