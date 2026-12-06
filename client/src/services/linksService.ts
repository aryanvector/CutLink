import { api } from './api';
import type { LinkAnalytics, LinkItem, LinkStatus, PaginatedLinks } from '../types/api';

export interface CreateLinkInput {
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string;
}

export interface UpdateLinkInput {
  originalUrl?: string;
  status?: LinkStatus;
  expiresAt?: string | null;
}

export async function listLinks(params: {
  page?: number;
  limit?: number;
  status?: LinkStatus | '';
}): Promise<PaginatedLinks> {
  const query: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  };
  if (params.status) {
    query.status = params.status;
  }

  const { data } = await api.get<{ success: true; data: PaginatedLinks }>('/links', {
    params: query,
  });
  return data.data;
}

export async function createLink(input: CreateLinkInput): Promise<LinkItem> {
  const payload: CreateLinkInput = { originalUrl: input.originalUrl };
  if (input.customAlias?.trim()) {
    payload.customAlias = input.customAlias.trim();
  }
  if (input.expiresAt) {
    payload.expiresAt = input.expiresAt;
  }

  const { data } = await api.post<{ success: true; data: { link: LinkItem } }>('/links', payload);
  return data.data.link;
}

export async function updateLink(id: string, input: UpdateLinkInput): Promise<LinkItem> {
  const { data } = await api.patch<{ success: true; data: { link: LinkItem } }>(
    `/links/${id}`,
    input
  );
  return data.data.link;
}

export async function deleteLink(id: string): Promise<void> {
  await api.delete(`/links/${id}`);
}

export async function fetchLinkAnalytics(id: string, days = 30): Promise<LinkAnalytics> {
  const { data } = await api.get<{ success: true; data: LinkAnalytics }>(
    `/links/${id}/analytics`,
    { params: { days } }
  );
  return data.data;
}
