import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Link2,
  Settings,
  Trash2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { createLink } from '../services/linksService';
import type { LinkItem } from '../types/api';

const GUEST_LINKS_KEY = 'cutlink_guest_links';
const MAX_GUEST_LINKS = 10;

function loadGuestLinks(): LinkItem[] {
  try {
    const raw = localStorage.getItem(GUEST_LINKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestLinks(links: LinkItem[]): void {
  try {
    localStorage.setItem(GUEST_LINKS_KEY, JSON.stringify(links.slice(0, MAX_GUEST_LINKS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function HomePage() {
  const { user } = useAuth();

  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestLink, setLatestLink] = useState<LinkItem | null>(null);
  const [recentLinks, setRecentLinks] = useState<LinkItem[]>(() => loadGuestLinks());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const link = await createLink({
        originalUrl: originalUrl.trim(),
        customAlias: customAlias.trim() || undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      });

      setLatestLink(link);
      setOriginalUrl('');
      setCustomAlias('');
      setExpiresAt('');

      const updated = [link, ...recentLinks.filter((item) => item.id !== link.id)].slice(
        0,
        MAX_GUEST_LINKS
      );
      setRecentLinks(updated);
      saveGuestLinks(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to shorten URL'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy(link: LinkItem) {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      setCopiedId(link.id);
      setTimeout(() => {
        setCopiedId((current) => (current === link.id ? null : current));
      }, 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  function handleClearHistory() {
    setRecentLinks([]);
    localStorage.removeItem(GUEST_LINKS_KEY);
  }

  return (
    <div className="cutlink-ambient min-h-screen bg-[#090A10] text-[#F5F6FA]">
      {/* Navigation */}
      <header className="border-b border-[#292D3B]/70 bg-[#090A10]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#F5F6FA]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2F6BFF]/15 text-[#2F6BFF]">
              <Link2 className="h-4 w-4" />
            </span>
            <span>
              Cut<span className="text-[#2F6BFF]">Link</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-[#9298A8] md:flex">
            <a href="#features" className="transition-colors hover:text-[#F5F6FA]">
              Features
            </a>
            <Link
              to={user ? '/dashboard' : '/login'}
              className="transition-colors hover:text-[#F5F6FA]"
            >
              Analytics
            </Link>
            <a href="#account-cta" className="transition-colors hover:text-[#F5F6FA]">
              Accounts
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2F6BFF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2F6BFF]/90"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-[#292D3B] bg-[#12141D] px-4 py-2 text-sm font-medium text-[#F5F6FA] transition-colors hover:bg-[#191C27]"
                >
                  Log in
                </Link>
                <Link
                  to="/login?mode=register"
                  className="rounded-lg bg-[#2F6BFF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2F6BFF]/90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero & Shortener */}
      <section className="mx-auto max-w-4xl px-4 pb-12 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-[#F5F6FA] sm:text-6xl">
            Shorten Links.
            <span className="block text-[#2F6BFF]">Track Insights.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#9298A8] sm:text-lg">
            Create clean, branded short links in seconds—no account required. Share them anywhere
            and unlock real-time click analytics when you sign in.
          </p>
        </div>

        {/* Shortener Card */}
        <div className="relative mt-8 overflow-hidden rounded-2xl border border-[#292D3B] bg-[#12141D] p-5 shadow-xl sm:p-6">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#FF7A1A]/60 to-transparent" />

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9298A8]" />
                <label htmlFor="home-url" className="sr-only">
                  Destination URL
                </label>
                <input
                  id="home-url"
                  type="url"
                  required
                  placeholder="Paste your long URL here..."
                  value={originalUrl}
                  onChange={(e) => setOriginalUrl(e.target.value)}
                  className="w-full rounded-xl border border-[#292D3B] bg-[#0E1018] py-3 pl-10 pr-4 text-sm text-[#F5F6FA] placeholder:text-[#9298A8]/70 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25 sm:text-base"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2F6BFF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2F6BFF]/90 disabled:opacity-60 sm:shrink-0 sm:text-base"
              >
                <span>{submitting ? 'Shortening...' : 'Shorten'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-[#292D3B]/80 pt-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="inline-flex items-center gap-2 self-start rounded-lg border border-[#292D3B] bg-[#191C27] px-3 py-1.5 text-xs font-medium text-[#9298A8] transition-colors hover:text-[#F5F6FA]"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>{showAdvanced ? 'Hide Options' : 'Advanced Options'}</span>
              </button>

              <div className="flex items-center gap-2">
                <label htmlFor="home-alias" className="text-xs font-medium text-[#FF7A1A]">
                  cut.ly/
                </label>
                <input
                  id="home-alias"
                  type="text"
                  placeholder="custom-alias"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  className="w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-1.5 text-xs text-[#F5F6FA] placeholder:text-[#9298A8]/60 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25 sm:w-44"
                />
              </div>
            </div>

            {showAdvanced && (
              <div className="rounded-xl border border-[#292D3B] bg-[#0E1018] p-3.5">
                <label htmlFor="home-expires" className="block text-xs font-medium text-[#9298A8]">
                  Link Expiration <span className="text-[#9298A8]/70">(optional)</span>
                </label>
                <input
                  id="home-expires"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#12141D] px-3 py-2 text-sm text-[#F5F6FA] focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25 sm:max-w-xs"
                />
              </div>
            )}
          </form>

          {/* Immediate Result */}
          {latestLink && (
            <div className="mt-5 rounded-xl border border-[#2F6BFF]/35 bg-[#2F6BFF]/10 p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#2F6BFF]">
                    Short link ready
                  </p>
                  <a
                    href={latestLink.shortUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-[#F5F6FA] hover:text-[#2F6BFF] sm:text-lg"
                  >
                    <span className="truncate">{latestLink.shortUrl}</span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[#9298A8]" />
                  </a>
                  <p className="mt-0.5 truncate text-xs text-[#9298A8]">
                    {latestLink.originalUrl}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(latestLink)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#2F6BFF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2F6BFF]/90"
                >
                  {copiedId === latestLink.id ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Local Guest Recent Links */}
        {recentLinks.length > 0 && (
          <div className="mt-6 rounded-xl border border-[#292D3B] bg-[#12141D] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F6FA]">
                Recent links in this browser
              </h2>
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9298A8] hover:text-[#F5F6FA]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <ul className="mt-3 divide-y divide-[#292D3B]/70">
              {recentLinks.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <a
                      href={item.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-[#2F6BFF] hover:underline"
                    >
                      {item.shortUrl}
                    </a>
                    <p className="truncate text-xs text-[#9298A8]">{item.originalUrl}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopy(item)}
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#292D3B] bg-[#191C27] px-3 py-1.5 text-xs font-medium text-[#F5F6FA] hover:bg-[#292D3B]/60 sm:self-auto"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#9298A8]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2F6BFF]/12 text-[#2F6BFF]">
              <Zap className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#F5F6FA]">Fast &amp; Reliable</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9298A8]">
              Redis-cached HTTP 302 redirects with automatic MongoDB fallback and high availability.
            </p>
          </div>

          <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2F6BFF]/12 text-[#2F6BFF]">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#F5F6FA]">Detailed Analytics</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9298A8]">
              Track total clicks, unique visitors, referrers, devices, browsers, and OS in real time.
            </p>
          </div>

          <div className="rounded-xl border border-[#292D3B] bg-[#12141D] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FF7A1A]/12 text-[#FF7A1A]">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#F5F6FA]">Custom Links</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9298A8]">
              Create memorable custom aliases and optional expiration dates with built-in URL safety.
            </p>
          </div>
        </div>

        {/* Account CTA */}
        <div
          id="account-cta"
          className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#FF7A1A]/35 bg-[#12141D] p-6 sm:flex-row sm:items-center sm:p-8"
        >
          <div>
            <h2 className="text-lg font-semibold text-[#F5F6FA]">
              {user
                ? 'Manage your links & analytics'
                : 'Unlock persistent link management & analytics'}
            </h2>
            <p className="mt-1 text-sm text-[#9298A8]">
              {user
                ? 'Open your dashboard to inspect click trends, edit destinations, and manage active links.'
                : 'Create a free CutLink account to organize links, edit destinations anytime, and track full audience insights.'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2F6BFF] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2F6BFF]/90"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-[#292D3B] bg-[#191C27] px-4 py-2.5 text-sm font-medium text-[#F5F6FA] hover:bg-[#292D3B]/60"
                >
                  Log in
                </Link>
                <Link
                  to="/login?mode=register"
                  className="rounded-lg bg-[#2F6BFF] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2F6BFF]/90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
