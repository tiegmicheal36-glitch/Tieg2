import {api, isApiConfigured} from './api';

export const MEDIA_ENDPOINTS = {
  collection: '/media',
  item: (id: string) => `/media/${encodeURIComponent(id)}`,
} as const;

export const isMediaApiEnabled =
  isApiConfigured && import.meta.env.VITE_MEDIA_API_ENABLED === 'true';

function ensureMediaApiEnabled() {
  if (!isMediaApiEnabled) {
    throw new Error('Image management is unavailable until the Railway media API is configured.');
  }
}

export function getMedia(): Promise<unknown> {
  ensureMediaApiEnabled();
  return api<unknown>(MEDIA_ENDPOINTS.collection);
}

export function getMediaItem(id: string): Promise<unknown> {
  ensureMediaApiEnabled();
  return api<unknown>(MEDIA_ENDPOINTS.item(id));
}

export function uploadMedia(formData: FormData): Promise<unknown> {
  ensureMediaApiEnabled();
  return api<unknown>(MEDIA_ENDPOINTS.collection, {
    method: 'POST',
    body: formData,
  });
}

export function deleteMedia(id: string): Promise<unknown> {
  ensureMediaApiEnabled();
  return api<unknown>(MEDIA_ENDPOINTS.item(id), {
    method: 'DELETE',
  });
}
