import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { reversedPlaylists, setReversed } from './reversed-playlists';

describe('reversedPlaylists', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('adds and removes playlists without duplicates', async () => {
    expect(await reversedPlaylists.getValue()).toEqual([]);
    await setReversed('PL1', true);
    await setReversed('PL1', true);
    await setReversed('PL2', true);
    expect(await reversedPlaylists.getValue()).toEqual(['PL1', 'PL2']);
    await setReversed('PL1', false);
    expect(await reversedPlaylists.getValue()).toEqual(['PL2']);
  });
});
