export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthPayload {
  user: User;
  token: string;
}

export type LinkStatus = 'active' | 'inactive';

export interface LinkItem {
  id: string;
  userId: string | null;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  clicks: number;
  status: LinkStatus;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedLinks {
  links: LinkItem[];
  pagination: PaginationMeta;
}

export interface ClickTrendPoint {
  date: string;
  clicks: number;
}

export interface ReferrerStat {
  referrer: string;
  clicks: number;
}

export interface DeviceStat {
  device: string;
  clicks: number;
}

export interface BrowserStat {
  browser: string;
  clicks: number;
}

export interface OsStat {
  os: string;
  clicks: number;
}

export interface AnalyticsOverview {
  days: number;
  totalLinks: number;
  activeLinks: number;
  totalClicks: number;
  uniqueVisitors: number;
  clicksOverTime: ClickTrendPoint[];
  referrers: ReferrerStat[];
  devices: DeviceStat[];
  browsers: BrowserStat[];
  operatingSystems: OsStat[];
}

export interface LinkAnalytics {
  days: number;
  link: LinkItem;
  totalClicks: number;
  uniqueVisitors: number;
  clicksOverTime: ClickTrendPoint[];
  referrers: ReferrerStat[];
  devices: DeviceStat[];
  browsers: BrowserStat[];
  operatingSystems: OsStat[];
}

export interface TopLinkItem {
  linkId: string;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  status: LinkStatus;
  totalClicks: number;
  uniqueVisitors: number;
}

export interface RecentClickEvent {
  id: string;
  linkId: string | null;
  shortCode: string | null;
  originalUrl: string | null;
  visitorId: string;
  referrer: string;
  browser: string;
  os: string;
  device: string;
  clickedAt: string;
}

