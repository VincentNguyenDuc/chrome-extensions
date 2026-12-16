import { isReversible } from './playlist';
import { asMainVideo, getCurrentIndex, getPlaylistItems, isAdShowing } from './youtube-dom';

/**
 * How close to the end (in seconds of media time at 1x) we act on the current video.
 * `timeupdate` fires roughly every 250ms, so this must be comfortably larger than that.
 */
const NEAR_END_SECONDS = 0.5;

const NEXT_BUTTON = '.ytp-next-button';
const PREV_BUTTON = '.ytp-prev-button';

/** Playlist direction: -1 = towards video #1 (reverse "next"), +1 = towards the end. */
type Direction = -1 | 1;

export type StepResult = 'navigated' | 'edge' | 'inactive';

export interface ReverserOptions {
  doc: Document;
  getUrl: () => URL;
  isReversed: (playlistId: string) => boolean;
}

/**
 * Makes a playlist play backwards:
 * - Just before the current video ends, click the previous item in the playlist panel, and
 *   swallow the `ended` event so YouTube's own autoplay doesn't move forward.
 * - The player's Next/Previous buttons and Shift+N/Shift+P are swapped.
 */
export function createReverser({ doc, getUrl, isReversed }: ReverserOptions) {
  // v|index of the video we already acted on, so near-end + ended don't double-navigate.
  let handledKey: string | null = null;

  function activePlaylistId(): string | null {
    const url = getUrl();
    if (url.pathname !== '/watch') return null;
    const id = url.searchParams.get('list');
    return id && isReversible(id) && isReversed(id) ? id : null;
  }

  /** Navigate one item in `direction` from the current video. */
  function step(direction: Direction): StepResult {
    const playlistId = activePlaylistId();
    if (!playlistId) return 'inactive';
    const items = getPlaylistItems(doc, playlistId);
    const current = getCurrentIndex(items, getUrl());
    if (current === null) return 'inactive';
    if (direction === -1 && current <= 1) return 'edge';
    const target = items.find((i) => i.index === current + direction);
    if (!target) return direction === 1 ? 'edge' : 'inactive';
    target.anchor.click(); // YouTube intercepts this as an in-app navigation.
    return 'navigated';
  }

  /** The current video is (about to be) over: go to the previous one, or stop at #1. */
  function finishVideo(): StepResult | 'already-handled' {
    const url = getUrl();
    const key = `${url.searchParams.get('v')}|${url.searchParams.get('index')}`;
    if (handledKey === key) return 'already-handled';
    const result = step(-1);
    if (result !== 'inactive') handledKey = key;
    return result;
  }

  function onTimeUpdate(event: Event): void {
    const video = asMainVideo(event.target);
    if (!video || video.paused || video.loop || isAdShowing(doc)) return;
    if (!Number.isFinite(video.duration) || video.duration < 1) return;
    const remaining = video.duration - video.currentTime;
    if (remaining <= NEAR_END_SECONDS * Math.max(1, video.playbackRate)) finishVideo();
  }

  /** Fallback in case no `timeupdate` landed in the near-end window. */
  function onEnded(event: Event): void {
    const video = asMainVideo(event.target);
    if (!video || video.loop || isAdShowing(doc)) return;
    if (finishVideo() !== 'inactive') event.stopImmediatePropagation();
  }

  function swallow(event: Event, direction: Direction): void {
    if (!activePlaylistId()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    step(direction);
  }

  /** Player Next button → previous item in the list, Previous button → next item. */
  function onClick(event: MouseEvent): void {
    const button = (event.target as Element | null)?.closest?.(`${NEXT_BUTTON}, ${PREV_BUTTON}`);
    if (!button?.closest('#movie_player')) return;
    swallow(event, button.matches(NEXT_BUTTON) ? -1 : 1);
  }

  /** YouTube's Shift+N (next) / Shift+P (previous) shortcuts, swapped. */
  function onKeyDown(event: KeyboardEvent): void {
    if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if ((key !== 'n' && key !== 'p') || isEditable(event.target)) return;
    swallow(event, key === 'n' ? -1 : 1);
  }

  return {
    onTimeUpdate,
    onEnded,
    onClick,
    onKeyDown,
    activePlaylistId,
    /** Call after each in-app navigation. */
    reset: () => {
      handledKey = null;
    },
  };
}

function isEditable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return Boolean(
    el?.isContentEditable ||
      el?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'),
  );
}
