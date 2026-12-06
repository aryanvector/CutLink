import { useEffect, useState } from 'react';
import { Activity, BarChart3, ExternalLink, Link2, MousePointerClick, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ClickTrendChart } from '../components/ClickTrendChart';
import { StatCard } from '../components/StatCard';
import {
  fetchAnalyticsOverview,
  fetchRecentClicks,
  fetchTopLinks,
} from '../services/analyticsService';
import { getApiErrorMessage } from '../services/api';
import type { AnalyticsOverview, RecentClickEvent, TopLinkItem } from '../types/api';

const DAY_OPTIONS = [7, 30, 90] as const;

export function DashboardPage() {
  const [days, setDays] = useState<number>(30);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [topLinks, setTopLinks] = useState<TopLinkItem[]>([]);
  const [recentEvents, setRecentEvents] = useState<RecentClickEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchAnalyticsOverview(days),
      fetchTopLinks(days, 5),
      fetchRecentClicks(8),
    ])
      .then(([overviewData, topLinksData, recentData]) => {
        if (!active) return;
        setOverview(overviewData);
        setTopLinks(topLinksData);
        setRecentEvents(recentData);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard analytics'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [days]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F5F6FA]">Dashboard</h1>
          <p className="text-sm text-[#9298A8]">Overview of your links and click performance</p>
        </div>

        <div className="inline-flex self-start rounded-lg border border-[#292D3B] bg-[#12141D] p-1">
          {DAY_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDays(opt)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                days === opt
                  ? 'bg-[#2F6BFF] text-white'
                  : 'text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]'
              }`}
            >
              Last {opt}d
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-[#292D3B] bg-[#12141D]" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Links"
              value={overview?.totalLinks ?? 0}
              icon={Link2}
              subtext={`${overview?.activeLinks ?? 0} active`}
            />
            <StatCard
              label="Total Clicks"
              value={overview?.totalClicks ?? 0}
              icon={MousePointerClick}
              subtext={`Last ${days} days`}
            />
            <StatCard
              label="Unique Visitors"
              value={overview?.uniqueVisitors ?? 0}
              icon={Users}
              accent="orange"
              subtext={`Last ${days} days`}
            />
          </div>

          <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F5F6FA]">Click Trends</h2>
              <span className="text-xs text-[#9298A8]">Daily clicks</span>
            </div>
            <ClickTrendChart data={overview?.clicksOverTime ?? []} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Performing Links */}
            <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#F5F6FA]">Top Performing Links</h2>
                <Link to="/links" className="text-xs font-medium text-[#2F6BFF] hover:underline">
                  View all
                </Link>
              </div>

              {topLinks.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#9298A8]">
                  No clicks recorded in this period yet.
                </p>
              ) : (
                <div className="divide-y divide-[#292D3B]/70">
                  {topLinks.map((item) => (
                    <div key={item.linkId} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/links/${item.linkId}/analytics`}
                            className="truncate text-sm font-medium text-[#2F6BFF] hover:underline"
                          >
                            /{item.shortCode}
                          </Link>
                          <a
                            href={item.originalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#9298A8] hover:text-[#F5F6FA]"
                            title="Open destination"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                        <p className="truncate text-xs text-[#9298A8]">{item.originalUrl}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-right">
                        <div>
                          <p className="text-sm font-semibold text-[#F5F6FA]">{item.totalClicks}</p>
                          <p className="text-xs text-[#9298A8]">{item.uniqueVisitors} unique</p>
                        </div>
                        <Link
                          to={`/links/${item.linkId}/analytics`}
                          className="rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-[#2F6BFF]"
                          title="View analytics"
                        >
                          <BarChart3 className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#F5F6FA]">Recent Activity</h2>
                <Activity className="h-4 w-4 text-[#FF7A1A]" />
              </div>

              {recentEvents.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#9298A8]">
                  No recent clicks recorded.
                </p>
              ) : (
                <div className="divide-y divide-[#292D3B]/70">
                  {recentEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F5F6FA]">
                          {ev.shortCode ? `/${ev.shortCode}` : 'Deleted link'}
                        </p>
                        <p className="truncate text-xs text-[#9298A8]">
                          {ev.browser} · {ev.os} · {ev.device} · {ev.referrer}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-[#9298A8]">
                        {new Date(ev.clickedAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
