// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { LIST, recordClicks, renderWatchPage, watchUrl } from '../tests/fixtures';
import { createReverser } from './reverser';

let clicked: string[];
let url: URL;
let reversedIds: Set<string>;
let ytEndedHandler: Mock<(event: Event) => void>;
let listeners: AbortController;

function setup(current: number, options: Parameters<typeof renderWatchPage>[0] = {}) {
  renderWatchPage({ selected: current, ...options });
  url = watchUrl(current);
  const reverser = createReverser({
    doc: document,
    getUrl: () => url,
    isReversed: (id) => reversedIds.has(id),
  });
  window.addEventListener('timeupdate', reverser.onTimeUpdate, {
    capture: true,
    signal: listeners.signal,
  });
  window.addEventListener('ended', reverser.onEnded, { capture: true, signal: listeners.signal });
  window.addEventListener('click', reverser.onClick, { capture: true, signal: listeners.signal });
  window.addEventListener('keydown', reverser.onKeyDown, {
    capture: true,
    signal: listeners.signal,
  });

  // Stand-in for YouTube's own autoplay listener on the <video>.
  const video = document.querySelector('video') as HTMLVideoElement;
  video.addEventListener('ended', ytEndedHandler);
  return { reverser, video };
}

function playAt(video: HTMLVideoElement, currentTime: number, duration = 100) {
  Object.defineProperty(video, 'duration', { configurable: true, value: duration });
  Object.defineProperty(video, 'currentTime', { configurable: true, value: currentTime });
  Object.defineProperty(video, 'paused', { configurable: true, value: false });
  video.dispatchEvent(new Event('timeupdate'));
}

function end(video: HTMLVideoElement) {
  Object.defineProperty(video, 'paused', { configurable: true, value: true });
  video.dispatchEvent(new Event('ended'));
}

beforeEach(() => {
  document.body.innerHTML = '';
  reversedIds = new Set([LIST]);
  ytEndedHandler = vi.fn();
  listeners = new AbortController();
  clicked = recordClicks(listeners.signal);
});

afterEach(() => {
  listeners.abort();
});

describe('reverser', () => {
  it('does nothing mid-video', () => {
    const { video } = setup(3);
    playAt(video, 50);
    expect(clicked).toEqual([]);
  });

  it('goes to the previous video just before the end and hides `ended` from YouTube', () => {
    const { video } = setup(3);
    playAt(video, 99.7);
    expect(clicked).toEqual([`/watch?v=vid2&list=${LIST}&index=2&pp=x`]);

    end(video);
    expect(clicked).toHaveLength(1); // no double navigation
    expect(ytEndedHandler).not.toHaveBeenCalled();
  });

  it('scales the near-end window with playback speed', () => {
    const { video } = setup(3);
    video.playbackRate = 2;
    playAt(video, 99.2);
    expect(clicked).toHaveLength(1);
  });

  it('handles `ended` directly if timeupdate never fired near the end', () => {
    const { video } = setup(3);
    end(video);
    expect(clicked).toEqual([`/watch?v=vid2&list=${LIST}&index=2&pp=x`]);
    expect(ytEndedHandler).not.toHaveBeenCalled();
  });

  it('stops at the first video instead of letting YouTube move forward', () => {
    const { video } = setup(1);
    playAt(video, 99.9);
    end(video);
    expect(clicked).toEqual([]);
    expect(ytEndedHandler).not.toHaveBeenCalled();
  });

  it('can act again after navigation resets it', () => {
    const { reverser, video } = setup(3);
    playAt(video, 99.9);
    url = watchUrl(2);
    reverser.reset();
    playAt(video, 99.9);
    expect(clicked.map((href) => new URL(href, url).searchParams.get('index'))).toEqual(['2', '1']);
  });

  it('leaves playlists that are not reversed alone', () => {
    reversedIds = new Set();
    const { video } = setup(3);
    playAt(video, 99.9);
    end(video);
    expect(clicked).toEqual([]);
    expect(ytEndedHandler).toHaveBeenCalledOnce();
  });

  it('ignores ads and looping videos', () => {
    const { video } = setup(3, { ad: true });
    playAt(video, 99.9);
    end(video);
    expect(clicked).toEqual([]);
    expect(ytEndedHandler).toHaveBeenCalledOnce();

    document.querySelector('#movie_player')?.classList.remove('ad-showing');
    video.loop = true;
    playAt(video, 99.9);
    expect(clicked).toEqual([]);
  });

  it('passes `ended` through when it cannot find the current video', () => {
    const { video } = setup(3);
    url = new URL(`https://www.youtube.com/watch?v=unknown&list=${LIST}`);
    end(video);
    expect(clicked).toEqual([]);
    expect(ytEndedHandler).toHaveBeenCalledOnce();
  });
});

describe('player Next/Previous', () => {
  const indexOf = (href: string) => new URL(href, url).searchParams.get('index');
  const press = (key: string, target: EventTarget = document.body) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: true, bubbles: true }));

  it('Next button goes to the previous item, Previous button to the next item', () => {
    setup(3);
    const ytNextHandler = vi.fn();
    const next = document.querySelector<HTMLElement>('.ytp-next-button');
    next?.addEventListener('click', ytNextHandler);

    next?.querySelector('svg')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.querySelector<HTMLElement>('.ytp-prev-button')?.click();

    expect(clicked.map(indexOf)).toEqual(['2', '4']);
    expect(ytNextHandler).not.toHaveBeenCalled();
  });

  it('Next on video #1 does nothing', () => {
    setup(1);
    document.querySelector<HTMLElement>('.ytp-next-button')?.click();
    expect(clicked).toEqual([]);
  });

  it('swaps Shift+N and Shift+P', () => {
    setup(3);
    const ytShortcutHandler = vi.fn();
    document.addEventListener('keydown', ytShortcutHandler, { signal: listeners.signal });
    press('N');
    press('P');
    expect(clicked.map(indexOf)).toEqual(['2', '4']);
    expect(ytShortcutHandler).not.toHaveBeenCalled();
  });

  it('ignores shortcuts while typing', () => {
    setup(3);
    document.body.insertAdjacentHTML('beforeend', '<input id="search" />');
    press('N', document.querySelector('#search') as HTMLElement);
    expect(clicked).toEqual([]);
  });

  it('leaves the buttons alone when the playlist is not reversed', () => {
    reversedIds = new Set();
    setup(3);
    document.querySelector<HTMLElement>('.ytp-next-button')?.click();
    press('N');
    expect(clicked).toEqual([`/watch?v=next&list=${LIST}`]);
  });
});
