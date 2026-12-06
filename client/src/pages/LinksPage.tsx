import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CreateLinkModal } from '../components/CreateLinkModal';
import { EditLinkModal } from '../components/EditLinkModal';
import { getApiErrorMessage } from '../services/api';
import { deleteLink, listLinks, updateLink } from '../services/linksService';
import type { LinkItem, LinkStatus, PaginationMeta } from '../types/api';

const PAGE_LIMIT = 10;

export function LinksPage() {
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<LinkStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listLinks({ page, limit: PAGE_LIMIT, status: statusFilter });
      setLinks(data.links);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load links'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  const handleCopy = async (link: LinkItem) => {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId((prev) => (prev === link.id ? null : prev)), 2000);
    } catch {
      setError('Could not copy to clipboard');
    }
  };

  const handleToggleStatus = async (link: LinkItem) => {
    setBusyId(link.id);
    setError(null);
    try {
      const nextStatus: LinkStatus = link.status === 'active' ? 'inactive' : 'active';
      const updated = await updateLink(link.id, { status: nextStatus });
      setLinks((prev) => prev.map((item) => (item.id === link.id ? updated : item)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update link status'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (link: LinkItem) => {
    if (!window.confirm(`Delete /${link.shortCode}? This action cannot be undone.`)) {
      return;
    }

    setBusyId(link.id);
    setError(null);
    try {
      await deleteLink(link.id);
      await loadLinks();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete link'));
    } finally {
      setBusyId(null);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleLinks = normalizedQuery
    ? links.filter(
        (link) =>
          link.shortCode.toLowerCase().includes(normalizedQuery) ||
          link.originalUrl.toLowerCase().includes(normalizedQuery)
      )
    : links;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F5F6FA]">Links</h1>
          <p className="text-sm text-[#9298A8]">Create, manage, and track your shortened URLs</p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2F6BFF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2F6BFF]/90"
        >
          <Plus className="h-4 w-4" />
          New link
        </button>
      </div>

      {/* Controls: Search + Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-[#292D3B] bg-[#12141D] p-1">
            {(
              [
                { label: 'All', value: '' },
                { label: 'Active', value: 'active' },
                { label: 'Inactive', value: 'inactive' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.value);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-[#2F6BFF] text-white'
                    : 'text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9298A8]" />
            <input
              type="search"
              placeholder="Filter current page..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-48 rounded-lg border border-[#292D3B] bg-[#0E1018] py-1.5 pl-8 pr-3 text-xs text-[#F5F6FA] placeholder:text-[#9298A8]/70 focus:border-[#2F6BFF] focus:outline-none sm:w-56"
            />
          </div>
        </div>

        <span className="text-xs text-[#9298A8]">{pagination.total} total links</span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-xl border border-[#292D3B] bg-[#12141D]" />
          ))}
        </div>
      ) : visibleLinks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#292D3B] bg-[#12141D] p-10 text-center">
          <p className="text-sm font-medium text-[#F5F6FA]">No links found</p>
          <p className="mt-1 text-xs text-[#9298A8]">
            {normalizedQuery
              ? 'No links on this page match your search.'
              : 'Create your first short link to start tracking clicks.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#292D3B] bg-[#12141D]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#292D3B] text-left text-sm">
              <thead className="bg-[#191C27] text-xs font-medium uppercase tracking-wider text-[#9298A8]">
                <tr>
                  <th className="px-4 py-3">Short URL</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Clicks</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292D3B]/70">
                {visibleLinks.map((link) => (
                  <tr key={link.id} className="transition-colors hover:bg-[#191C27]/60">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#2F6BFF]">{link.shortUrl}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy(link)}
                          title="Copy short URL"
                          className="rounded p-1 text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]"
                        >
                          {copiedId === link.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      {link.expiresAt && (
                        <p className="mt-0.5 text-xs text-[#9298A8]">
                          Expires {new Date(link.expiresAt).toLocaleDateString()}
                        </p>
                      )}
                    </td>

                    <td className="max-w-xs px-4 py-3.5">
                      <a
                        href={link.originalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-[#9298A8] hover:text-[#F5F6FA] hover:underline"
                      >
                        {link.originalUrl}
                      </a>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-[#F5F6FA]">
                      {link.clicks}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          link.status === 'active'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border-[#292D3B] bg-[#191C27] text-[#9298A8]'
                        }`}
                      >
                        {link.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/links/${link.id}/analytics`}
                          title="Analytics"
                          className="rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-[#2F6BFF]"
                        >
                          <BarChart3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEditingLink(link)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === link.id}
                          onClick={() => void handleToggleStatus(link)}
                          title={link.status === 'active' ? 'Deactivate' : 'Activate'}
                          className="rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-[#FF7A1A] disabled:opacity-40"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === link.id}
                          onClick={() => void handleDelete(link)}
                          title="Delete"
                          className="rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-red-400 disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#292D3B] px-4 py-3">
              <span className="text-xs text-[#9298A8]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#292D3B] bg-[#191C27] px-2.5 py-1.5 text-xs font-medium text-[#F5F6FA] hover:bg-[#292D3B]/60 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#292D3B] bg-[#191C27] px-2.5 py-1.5 text-xs font-medium text-[#F5F6FA] hover:bg-[#292D3B]/60 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <CreateLinkModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            setPage(1);
            void loadLinks();
          }}
        />
      )}

      {editingLink && (
        <EditLinkModal
          link={editingLink}
          onClose={() => setEditingLink(null)}
          onUpdated={(updated) => {
            setLinks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            setEditingLink(null);
          }}
        />
      )}
    </div>
  );
}
