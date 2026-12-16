/** A video entry in a playlist, parsed from a `/watch?v=…&list=…&index=…` link. */
export interface PlaylistItem {
  videoId: string;
  playlistId: string;
  /** 1-based position in the playlist, as used in YouTube URLs. */
  index: number;
  href: string;
}

export function parsePlaylistHref(
  href: string | null | undefined,
  base = 'https://www.youtube.com',
): PlaylistItem | null {
  if (!href) return null;
  let url: URL;
  try {
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (url.pathname !== '/watch') return null;
  const videoId = url.searchParams.get('v');
  const playlistId = url.searchParams.get('list');
  const index = Number(url.searchParams.get('index'));
  if (!videoId || !playlistId || !Number.isInteger(index) || index < 1) return null;
  return { videoId, playlistId, index, href: url.pathname + url.search };
}

/** Playlist ID from a watch (`/watch?list=`) or playlist (`/playlist?list=`) URL. */
export function getPlaylistId(url: URL): string | null {
  if (url.pathname !== '/watch' && url.pathname !== '/playlist') return null;
  return url.searchParams.get('list') || null;
}

/** Mixes (`RD…`) are endless, auto-generated lists, so "reverse" has no meaning for them. */
export function isReversible(playlistId: string): boolean {
  return !playlistId.startsWith('RD');
}

/** Parses the playlist panel's "12 / 345" counter. Handles 1,234 / 1.234 / 1 234 grouping. */
export function parseIndexMessage(
  text: string | null | undefined,
): { current: number; total: number } | null {
  const match = text?.match(/(\d+(?:[.,\s]\d{3})*)\s*\/\s*(\d+(?:[.,\s]\d{3})*)/);
  const [, current, total] = match ?? [];
  if (!current || !total) return null;
  const toInt = (s: string) => Number(s.replace(/\D/g, ''));
  return { current: toInt(current), total: toInt(total) };
}

export function lastItem<T extends PlaylistItem>(items: T[]): T | undefined {
  let last: T | undefined;
  for (const item of items) if (!last || item.index > last.index) last = item;
  return last;
}

export type JumpPlan<T extends PlaylistItem> =
  { kind: 'at-end' } | { kind: 'go'; item: T; final: boolean } | { kind: 'unknown' };

/**
 * Decide how to get to the end of the playlist. Long playlists only load a window of
 * items, so we may have to hop to the furthest loaded item and repeat (`final: false`).
 */
export function planJumpToEnd<T extends PlaylistItem>(
  items: T[],
  total: number | null,
  current: number | null,
): JumpPlan<T> {
  const last = lastItem(items);
  if (!last) return { kind: 'unknown' };
  const end = Math.max(total ?? 0, last.index);
  if (current !== null && current >= end) return { kind: 'at-end' };
  if (current !== null && last.index <= current) return { kind: 'unknown' };
  return { kind: 'go', item: last, final: last.index >= end };
}
