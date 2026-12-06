import { api } from './api';
import type { AnalyticsOverview, RecentClickEvent, TopLinkItem } from '../types/api';

export async function fetchAnalyticsOverview(days = 30): Promise<AnalyticsOverview> {
  const { data } = await api.get<{ success: true; data: AnalyticsOverview }>(
    '/analytics/overview',
    { params: { days } }
  );
  return data.data;
}

export async function fetchTopLinks(days = 30, limit = 5): Promise<TopLinkItem[]> {
  const { data } = await api.get<{ success: true; data: { days: number; links: TopLinkItem[] } }>(
    '/analytics/top-links',
    { params: { days, limit } }
  );
  return data.data.links;
}

export async function fetchRecentClicks(limit = 10): Promise<RecentClickEvent[]> {
  const { data } = await api.get<{ success: true; data: { events: RecentClickEvent[] } }>(
    '/analytics/recent',
    { params: { limit } }
  );
  return data.data.events;
}

