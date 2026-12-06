import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { getApiErrorMessage } from '../services/api';
import { createLink } from '../services/linksService';
import type { LinkItem } from '../types/api';

interface CreateLinkModalProps {
  onClose: () => void;
  onCreated: (link: LinkItem) => void;
}

export function CreateLinkModal({ onClose, onCreated }: CreateLinkModalProps) {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
      onCreated(link);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create link'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-[#292D3B] bg-[#12141D] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#F5F6FA]">Create short link</h2>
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
            <label htmlFor="create-url" className="block text-sm font-medium text-[#F5F6FA]">
              Destination URL
            </label>
            <input
              id="create-url"
              type="url"
              required
              placeholder="https://example.com/your-long-url"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2 text-sm text-[#F5F6FA] placeholder:text-[#9298A8]/60 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
            />
          </div>

          <div>
            <label htmlFor="create-alias" className="block text-sm font-medium text-[#F5F6FA]">
              Custom alias <span className="font-normal text-[#9298A8]">(optional)</span>
            </label>
            <input
              id="create-alias"
              type="text"
              placeholder="e.g. launch-2026"
              value={customAlias}
              onChange={(e) => setCustomAlias(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#292D3B] bg-[#0E1018] px-3 py-2 text-sm text-[#F5F6FA] placeholder:text-[#9298A8]/60 focus:border-[#2F6BFF] focus:outline-none focus:ring-2 focus:ring-[#2F6BFF]/25"
            />
            <p className="mt-1 text-xs text-[#9298A8]">
              3–32 characters: letters, numbers, hyphens, or underscores.
            </p>
          </div>

          <div>
            <label htmlFor="create-expires" className="block text-sm font-medium text-[#F5F6FA]">
              Expiration <span className="font-normal text-[#9298A8]">(optional)</span>
            </label>
            <input
              id="create-expires"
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
              {submitting ? 'Creating...' : 'Create link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
