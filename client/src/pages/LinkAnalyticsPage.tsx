import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, MousePointerClick, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ClickTrendChart } from '../components/ClickTrendChart';
import { StatCard } from '../components/StatCard';
import { getApiErrorMessage } from '../services/api';
import { fetchLinkAnalytics } from '../services/linksService';
import type { LinkAnalytics } from '../types/api';

const DAY_OPTIONS = [7, 30, 90] as const;

interface BreakdownCardProps {
  title: string;
  items: Array<{ label: string; clicks: number }>;
  total: number;
  barColor?: string;
}

function BreakdownCard({
  title,
  items,
  total,
  barColor = 'bg-[#2F6BFF]',
}: BreakdownCardProps) {
  return (
    <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-5">
      <h3 className="mb-4 text-base font-semibold text-[#F5F6FA]">{title}</h3>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#9298A8]">No data recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = total > 0 ? Math.round((item.clicks / total) * 100) : 0;
            return (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-[#F5F6FA]">{item.label}</span>
                  <span className="shrink-0 text-[#9298A8]">
                    {item.clicks} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E1018]">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LinkAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const [days, setDays] = useState<number>(30);
  const [analytics, setAnalytics] = useState<LinkAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    fetchLinkAnalytics(id, days)
      .then((data) => {
        if (active) setAnalytics(data);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load link analytics'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, days]);

  const handleCopy = async () => {
    if (!analytics) return;
    try {
      await navigator.clipboard.writeText(analytics.link.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link
            to="/links"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#9298A8] hover:text-[#F5F6FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to links
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F5F6FA]">Link Analytics</h1>
          {analytics && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-[#2F6BFF]">{analytics.link.shortUrl}</span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 rounded border border-[#292D3B] bg-[#12141D] px-2 py-0.5 text-xs text-[#F5F6FA] hover:bg-[#191C27]"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3 text-[#9298A8]" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <span className="text-[#9298A8]">→</span>
              <span className="truncate text-[#9298A8]">{analytics.link.originalUrl}</span>
            </div>
          )}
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
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-[#292D3B] bg-[#12141D]" />
          ))}
        </div>
      ) : (
        analytics && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Total Clicks"
                value={analytics.totalClicks}
                icon={MousePointerClick}
                subtext={`Last ${days} days (${analytics.link.clicks} all-time)`}
              />
              <StatCard
                label="Unique Visitors"
                value={analytics.uniqueVisitors}
                icon={Users}
                accent="orange"
                subtext={`Last ${days} days`}
              />
            </div>

            <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-5">
              <h2 className="mb-4 text-base font-semibold text-[#F5F6FA]">Click Trends</h2>
              <ClickTrendChart data={analytics.clicksOverTime} />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <BreakdownCard
                title="Referrers"
                total={analytics.totalClicks}
                items={analytics.referrers.map((r) => ({ label: r.referrer, clicks: r.clicks }))}
              />
              <BreakdownCard
                title="Devices"
                total={analytics.totalClicks}
                barColor="bg-[#FF7A1A]"
                items={analytics.devices.map((d) => ({ label: d.device, clicks: d.clicks }))}
              />
              <BreakdownCard
                title="Browsers"
                total={analytics.totalClicks}
                items={analytics.browsers.map((b) => ({ label: b.browser, clicks: b.clicks }))}
              />
              <BreakdownCard
                title="Operating Systems"
                total={analytics.totalClicks}
                items={analytics.operatingSystems.map((o) => ({ label: o.os, clicks: o.clicks }))}
              />
            </div>
          </>
        )
      )}
    </div>
  );
}
