import { type PlaylistItem, parseIndexMessage, parsePlaylistHref } from './playlist';

// YouTube DOM selectors. If YouTube changes its markup, this is the file to update.
const WATCH_PANEL_ITEM = 'ytd-watch-flexy ytd-playlist-panel-video-renderer';
const PLAYLIST_PAGE_ITEM = 'ytd-playlist-video-renderer';
const ITEM_LINK = 'a#wc-endpoint, a#video-title, a[href*="/watch"]';
const PANEL_COUNTER = [
  'ytd-watch-flexy ytd-playlist-panel-renderer .index-message',
  'ytd-watch-flexy ytd-playlist-panel-renderer #publisher-container',
];
const PANEL_TITLE = [
  'ytd-watch-flexy ytd-playlist-panel-renderer #header-description .title',
  'ytd-watch-flexy ytd-playlist-panel-renderer .title',
];

export interface DomPlaylistItem extends PlaylistItem {
  anchor: HTMLAnchorElement;
  /** YouTube marks the now-playing panel row with a `selected` attribute. */
  selected: boolean;
}

/**
 * Playlist items currently rendered on the page, deduplicated by index.
 * Falls back to scanning every link to this playlist if the known renderers aren't found.
 */
export function getPlaylistItems(root: ParentNode, playlistId: string): DomPlaylistItem[] {
  const byIndex = new Map<number, DomPlaylistItem>();
  const add = (anchor: HTMLAnchorElement | null, selected: boolean) => {
    const item = parsePlaylistHref(anchor?.getAttribute('href'));
    if (!anchor || !item || item.playlistId !== playlistId || byIndex.has(item.index)) return;
    byIndex.set(item.index, { ...item, anchor, selected });
  };

  for (const row of root.querySelectorAll(`${WATCH_PANEL_ITEM}, ${PLAYLIST_PAGE_ITEM}`)) {
    add(row.querySelector<HTMLAnchorElement>(ITEM_LINK), row.hasAttribute('selected'));
  }
  if (byIndex.size === 0) {
    for (const anchor of root.querySelectorAll<HTMLAnchorElement>('a[href*="list="]')) {
      add(anchor, false);
    }
  }
  return [...byIndex.values()].sort((a, b) => a.index - b.index);
}

/** 1-based index of the video playing at `url`, or null if it can't be determined. */
export function getCurrentIndex(items: DomPlaylistItem[], url: URL): number | null {
  const videoId = url.searchParams.get('v');
  const urlIndex = Number(url.searchParams.get('index'));
  const hasUrlIndex = Number.isInteger(urlIndex) && urlIndex >= 1;

  const selected = items.find((i) => i.selected);
  if (selected && selected.videoId === videoId) return selected.index;

  if (hasUrlIndex && items.some((i) => i.index === urlIndex && i.videoId === videoId)) {
    return urlIndex;
  }
  const matches = items.filter((i) => i.videoId === videoId);
  if (matches.length === 1 && matches[0]) return matches[0].index;
  if (hasUrlIndex) return urlIndex;
  return matches[0]?.index ?? null;
}

/** Total playlist length from the watch page's "12 / 345" counter. */
export function getTotalCount(root: ParentNode): number | null {
  for (const selector of PANEL_COUNTER) {
    const parsed = parseIndexMessage(root.querySelector(selector)?.textContent);
    if (parsed) return parsed.total;
  }
  return null;
}

export function getPlaylistTitle(doc: Document, url: URL): string | null {
  if (url.pathname === '/playlist') {
    return doc.title.replace(/\s*-\s*YouTube\s*$/, '').trim() || null;
  }
  for (const selector of PANEL_TITLE) {
    const text = doc.querySelector(selector)?.textContent?.trim();
    if (text) return text;
  }
  return null;
}

/** The main YouTube player `<video>`, if `target` is it. */
export function asMainVideo(target: EventTarget | null): HTMLVideoElement | null {
  const el = target as HTMLElement | null;
  if (el?.tagName !== 'VIDEO' || !el.closest('#movie_player')) return null;
  return el as HTMLVideoElement;
}

export function isAdShowing(root: ParentNode): boolean {
  return root.querySelector('#movie_player.ad-showing') !== null;
}
