// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { LIST, renderWatchPage, videoIdFor, watchUrl } from '../tests/fixtures';
import {
  asMainVideo,
  getCurrentIndex,
  getPlaylistItems,
  getPlaylistTitle,
  getTotalCount,
  isAdShowing,
} from './youtube-dom';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('getPlaylistItems', () => {
  it('reads panel rows in index order with selection state', () => {
    renderWatchPage({ indices: [3, 1, 2], selected: 2 });
    const items = getPlaylistItems(document, LIST);
    expect(items.map((i) => [i.index, i.videoId, i.selected])).toEqual([
      [1, 'vid1', false],
      [2, 'vid2', true],
      [3, 'vid3', false],
    ]);
  });

  it('ignores links to other playlists', () => {
    renderWatchPage();
    expect(getPlaylistItems(document, 'PLother')).toEqual([]);
  });

  it('falls back to any link to the playlist when renderers are unknown', () => {
    document.body.innerHTML = `
      <a href="/watch?v=a&list=${LIST}&index=1">1</a>
      <a href="/watch?v=b&list=${LIST}&index=2">2</a>
      <a href="/watch?v=c&list=PLother&index=3">x</a>`;
    expect(getPlaylistItems(document, LIST).map((i) => i.videoId)).toEqual(['a', 'b']);
  });

  it('reads playlist page rows', () => {
    document.body.innerHTML = `
      <ytd-playlist-video-renderer>
        <a id="video-title" href="/watch?v=a&list=${LIST}&index=1&pp=1">A</a>
      </ytd-playlist-video-renderer>`;
    expect(getPlaylistItems(document, LIST).map((i) => i.index)).toEqual([1]);
  });
});

describe('getCurrentIndex', () => {
  it('uses the selected row when it matches the URL', () => {
    renderWatchPage({ selected: 4 });
    expect(getCurrentIndex(getPlaylistItems(document, LIST), watchUrl(4))).toBe(4);
  });

  it('ignores a stale selected row and uses the URL', () => {
    renderWatchPage({ selected: 4 });
    expect(getCurrentIndex(getPlaylistItems(document, LIST), watchUrl(3))).toBe(3);
  });

  it('matches by video ID when the URL has no index', () => {
    renderWatchPage();
    const url = watchUrl(2, { withIndex: false });
    expect(getCurrentIndex(getPlaylistItems(document, LIST), url)).toBe(2);
  });

  it('disambiguates a video that appears twice using the URL index', () => {
    renderWatchPage();
    document
      .querySelectorAll('a')[4]
      ?.setAttribute('href', `/watch?v=${videoIdFor(2)}&list=${LIST}&index=5`);
    const url = new URL(`https://www.youtube.com/watch?v=${videoIdFor(2)}&list=${LIST}&index=5`);
    expect(getCurrentIndex(getPlaylistItems(document, LIST), url)).toBe(5);
  });

  it('returns null when nothing matches', () => {
    renderWatchPage();
    const url = new URL(`https://www.youtube.com/watch?v=nope&list=${LIST}`);
    expect(getCurrentIndex(getPlaylistItems(document, LIST), url)).toBeNull();
  });
});

describe('page details', () => {
  it('reads total count and title from the panel header', () => {
    renderWatchPage({ selected: 2, total: 120 });
    expect(getTotalCount(document)).toBe(120);
    expect(getPlaylistTitle(document, watchUrl(2))).toBe('My Playlist');
  });

  it('uses the document title on the playlist page', () => {
    document.title = 'Road Trip - YouTube';
    expect(
      getPlaylistTitle(document, new URL(`https://www.youtube.com/playlist?list=${LIST}`)),
    ).toBe('Road Trip');
  });

  it('identifies the main video and ads', () => {
    renderWatchPage({ ad: true });
    expect(asMainVideo(document.querySelector('video'))).not.toBeNull();
    expect(asMainVideo(document.createElement('video'))).toBeNull();
    expect(isAdShowing(document)).toBe(true);
  });
});
