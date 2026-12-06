import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { getApiErrorMessage } from '../services/api';
import { updateLink } from '../services/linksService';
import type { LinkItem, LinkStatus } from '../types/api';

interface EditLinkModalProps {
  link: LinkItem;
  onClose: () => void;
  onUpdated: (link: LinkItem) => void;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function EditLinkModal({ link, onClose, onUpdated }: EditLinkModalProps) {
  const [originalUrl, setOriginalUrl] = useState(link.originalUrl);
  const [status, setStatus] = useState<LinkStatus>(link.status);
  const [expiresAt, setExpiresAt] = useState(toDatetimeLocalValue(link.expiresAt));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const updated = await updateLink(link.id, {
        originalUrl: originalUrl.trim(),
        status,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      onUpdated(updated);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update link'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-[#292D3B] bg-[#12141D] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#F5F6FA]">Edit /{link.shortCode}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="edit-url" className="block text-sm font-medium text-[#F5F6FA]">
              Destination URL
            </label>
            <input
              id="edit-url"
              type="url"
              required
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2 text-sm text-[#F5F6FA] focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
            />
          </div>

          <div>
            <label htmlFor="edit-status" className="block text-sm font-medium text-[#F5F6FA]">
              Status
            </label>
            <select
              id="edit-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as LinkStatus)}
              className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2 text-sm text-[#F5F6FA] focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="edit-expires" className="block text-sm font-medium text-[#F5F6FA]">
                Expiration
              </label>
              {expiresAt && (
                <button
                  type="button"
                  onClick={() => setExpiresAt('')}
                  className="text-xs font-medium text-[#FF7A1A] hover:text-[#FF7A1A]/80"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              id="edit-expires"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2 text-sm text-[#F5F6FA] focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#292D3B] bg-[#191C27] px-4 py-2 text-sm font-medium text-[#F5F6FA] hover:bg-[#292D3B]/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2F6BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#2F6BFF]/90 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
