/** popup → content script */
export type ContentRequest = { type: 'get-status' } | { type: 'start-from-end' };

/** content script → background */
export type BackgroundRequest = { type: 'set-badge'; reversed: boolean };

export interface PlaylistStatus {
  playlistId: string;
  title: string | null;
  page: 'watch' | 'playlist';
  reversible: boolean;
  reversed: boolean;
  current: number | null;
  total: number | null;
}

export type StartFromEndResult = { ok: true; navigated: boolean } | { ok: false; error: string };
