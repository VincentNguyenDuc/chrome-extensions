import { describe, expect, it } from 'vitest';
import {
  getPlaylistId,
  isReversible,
  type PlaylistItem,
  parseIndexMessage,
  parsePlaylistHref,
  planJumpToEnd,
} from './playlist';

const item = (index: number): PlaylistItem => ({
  videoId: `v${index}`,
  playlistId: 'PL1',
  index,
  href: `/watch?v=v${index}&list=PL1&index=${index}`,
});

describe('parsePlaylistHref', () => {
  it('parses playlist watch links', () => {
    expect(parsePlaylistHref('/watch?v=abc&list=PL1&index=7&pp=xyz')).toEqual({
      videoId: 'abc',
      playlistId: 'PL1',
      index: 7,
      href: '/watch?v=abc&list=PL1&index=7&pp=xyz',
    });
  });

  it.each([
    null,
    '',
    '/watch?v=abc',
    '/watch?v=abc&list=PL1',
    '/watch?v=abc&list=PL1&index=0',
    '/watch?list=PL1&index=3',
    '/shorts/abc?list=PL1&index=1',
  ])('rejects %s', (href) => {
    expect(parsePlaylistHref(href)).toBeNull();
  });
});

describe('getPlaylistId', () => {
  it('reads list from watch and playlist pages only', () => {
    expect(getPlaylistId(new URL('https://www.youtube.com/watch?v=a&list=PL1'))).toBe('PL1');
    expect(getPlaylistId(new URL('https://www.youtube.com/playlist?list=PL2'))).toBe('PL2');
    expect(getPlaylistId(new URL('https://www.youtube.com/watch?v=a'))).toBeNull();
    expect(getPlaylistId(new URL('https://www.youtube.com/results?list=PL1'))).toBeNull();
  });
});

describe('isReversible', () => {
  it('excludes mixes', () => {
    expect(isReversible('PL123')).toBe(true);
    expect(isReversible('WL')).toBe(true);
    expect(isReversible('RDabc')).toBe(false);
  });
});

describe('parseIndexMessage', () => {
  it.each([
    ['3 / 39', { current: 3, total: 39 }],
    ['12/345', { current: 12, total: 345 }],
    ['1,234 / 5,000', { current: 1234, total: 5000 }],
    ['1.234 / 5.000', { current: 1234, total: 5000 }],
    ['1 234 / 5 000', { current: 1234, total: 5000 }],
    ['Gentle Lo-Fi Days - 7 / 40', { current: 7, total: 40 }],
  ])('%s', (text, expected) => {
    expect(parseIndexMessage(text)).toEqual(expected);
  });

  it('returns null without a counter', () => {
    expect(parseIndexMessage('My playlist')).toBeNull();
    expect(parseIndexMessage(undefined)).toBeNull();
  });
});

describe('planJumpToEnd', () => {
  it('goes straight to the last item when everything is loaded', () => {
    expect(planJumpToEnd([item(1), item(2), item(3)], 3, 1)).toEqual({
      kind: 'go',
      item: item(3),
      final: true,
    });
  });

  it('hops to the furthest loaded item when the playlist is longer than what is loaded', () => {
    expect(planJumpToEnd([item(1), item(2), item(3)], 500, 1)).toEqual({
      kind: 'go',
      item: item(3),
      final: false,
    });
  });

  it('reports when already at the end', () => {
    expect(planJumpToEnd([item(1), item(2), item(3)], 3, 3)).toEqual({ kind: 'at-end' });
  });

  it('gives up when it cannot make progress', () => {
    expect(planJumpToEnd([item(1), item(2)], 10, 2)).toEqual({ kind: 'unknown' });
    expect(planJumpToEnd([], 10, 1)).toEqual({ kind: 'unknown' });
  });

  it('uses the loaded items when the total is unknown', () => {
    expect(planJumpToEnd([item(4), item(9)], null, null)).toEqual({
      kind: 'go',
      item: item(9),
      final: true,
    });
  });
});
