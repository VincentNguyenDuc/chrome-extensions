import { isReversible } from './playlist';
import { asMainVideo, getCurrentIndex, getPlaylistItems, isAdShowing } from './youtube-dom';

/**
 * How close to the end (in seconds of media time at 1x) we jump to the previous video.
 * `timeupdate` fires roughly every 250ms, so this must be comfortably larger than that.
 */
const NEAR_END_SECONDS = 0.5;

export type AdvanceResult = 'navigated' | 'at-start' | 'already-handled' | 'inactive';

export interface ReverserOptions {
  doc: Document;
  getUrl: () => URL;
  isReversed: (playlistId: string) => boolean;
}

/**
 * Makes a playlist play backwards: when the current video is about to end, click the
 * previous item in the playlist panel, and swallow the `ended` event so YouTube's own
 * autoplay never moves forward.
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

  function advance(): AdvanceResult {
    const playlistId = activePlaylistId();
    if (!playlistId) return 'inactive';
    const url = getUrl();
    const key = `${url.searchParams.get('v')}|${url.searchParams.get('index')}`;
    if (handledKey === key) return 'already-handled';

    const items = getPlaylistItems(doc, playlistId);
    const current = getCurrentIndex(items, url);
    if (current === null) return 'inactive';
    if (current <= 1) {
      // Reached the start of the playlist: the reversed playlist is finished.
      handledKey = key;
      return 'at-start';
    }
    const previous = items.find((i) => i.index === current - 1);
    if (!previous) return 'inactive';

    handledKey = key;
    previous.anchor.click(); // YouTube intercepts this as an in-app navigation.
    return 'navigated';
  }

  function onTimeUpdate(event: Event): void {
    const video = asMainVideo(event.target);
    if (!video || video.paused || video.loop || isAdShowing(doc)) return;
    if (!Number.isFinite(video.duration) || video.duration < 1) return;
    const remaining = video.duration - video.currentTime;
    if (remaining <= NEAR_END_SECONDS * Math.max(1, video.playbackRate)) advance();
  }

  function onEnded(event: Event): void {
    const video = asMainVideo(event.target);
    if (!video || video.loop || isAdShowing(doc)) return;
    if (advance() !== 'inactive') event.stopImmediatePropagation();
  }

  return {
    onTimeUpdate,
    onEnded,
    activePlaylistId,
    /** Call after each in-app navigation. */
    reset: () => {
      handledKey = null;
    },
  };
}
