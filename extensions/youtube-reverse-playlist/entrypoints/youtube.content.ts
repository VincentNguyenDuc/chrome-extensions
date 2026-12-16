import type { ContentRequest, PlaylistStatus, StartFromEndResult } from '@/utils/messages';
import { getPlaylistId, isReversible, planJumpToEnd } from '@/utils/playlist';
import { reversedPlaylists } from '@/utils/reversed-playlists';
import { createReverser } from '@/utils/reverser';
import {
  getCurrentIndex,
  getPlaylistItems,
  getPlaylistTitle,
  getTotalCount,
} from '@/utils/youtube-dom';

/** Survives YouTube's in-app navigations within this tab while hopping to the end. */
const PENDING_JUMP_KEY = 'reverse-playlist:jump-to-end';

export default defineContentScript({
  matches: ['*://www.youtube.com/*'],
  runAt: 'document_idle',

  async main(ctx) {
    let reversed = new Set(await reversedPlaylists.getValue());
    const currentUrl = () => new URL(location.href);

    const reverser = createReverser({
      doc: document,
      getUrl: currentUrl,
      isReversed: (id) => reversed.has(id),
    });

    // Capture phase on window runs before YouTube's own listeners on the <video>.
    ctx.addEventListener(window, 'timeupdate', reverser.onTimeUpdate, { capture: true });
    ctx.addEventListener(window, 'ended', reverser.onEnded, { capture: true });
    ctx.addEventListener(window, 'click', reverser.onClick, { capture: true });
    ctx.addEventListener(window, 'keydown', reverser.onKeyDown, { capture: true });

    function syncBadge() {
      const id = getPlaylistId(currentUrl());
      const isOn = id !== null && isReversible(id) && reversed.has(id);
      browser.runtime.sendMessage({ type: 'set-badge', reversed: isOn }).catch(() => {});
    }

    const unwatch = reversedPlaylists.watch((ids) => {
      reversed = new Set(ids);
      syncBadge();
    });
    ctx.onInvalidated(unwatch);

    function getStatus(): PlaylistStatus | null {
      const url = currentUrl();
      const playlistId = getPlaylistId(url);
      if (!playlistId) return null;
      const items = getPlaylistItems(document, playlistId);
      const onWatch = url.pathname === '/watch';
      return {
        playlistId,
        title: getPlaylistTitle(document, url),
        page: onWatch ? 'watch' : 'playlist',
        reversible: isReversible(playlistId),
        reversed: reversed.has(playlistId),
        current: onWatch ? getCurrentIndex(items, url) : null,
        total: onWatch ? getTotalCount(document) : null,
      };
    }

    function startFromEnd(): StartFromEndResult {
      const url = currentUrl();
      const playlistId = getPlaylistId(url);
      if (!playlistId) return { ok: false, error: 'This page is not a playlist.' };

      const items = getPlaylistItems(document, playlistId);
      const onWatch = url.pathname === '/watch';
      const plan = planJumpToEnd(
        items,
        onWatch ? getTotalCount(document) : null,
        onWatch ? getCurrentIndex(items, url) : null,
      );

      if (plan.kind === 'at-end') {
        sessionStorage.removeItem(PENDING_JUMP_KEY);
        return { ok: true, navigated: false };
      }
      if (plan.kind === 'unknown') {
        sessionStorage.removeItem(PENDING_JUMP_KEY);
        return { ok: false, error: "Couldn't find the playlist's videos on this page." };
      }
      // On the playlist page we never know the true total, so always re-check after landing.
      if (plan.final && onWatch) sessionStorage.removeItem(PENDING_JUMP_KEY);
      else sessionStorage.setItem(PENDING_JUMP_KEY, playlistId);
      plan.item.anchor.click();
      return { ok: true, navigated: true };
    }

    /** Wait until the playlist panel reflects the video in the URL (it updates async). */
    async function waitForPanel(playlistId: string): Promise<void> {
      for (let i = 0; i < 25 && !ctx.isInvalid; i++) {
        const url = currentUrl();
        const items = getPlaylistItems(document, playlistId);
        const selected = items.find((item) => item.selected);
        if (selected?.videoId === url.searchParams.get('v')) return;
        await new Promise<void>((resolve) => ctx.setTimeout(resolve, 200));
      }
    }

    async function resumePendingJump() {
      const pending = sessionStorage.getItem(PENDING_JUMP_KEY);
      if (!pending) return;
      const url = currentUrl();
      if (url.pathname !== '/watch' || getPlaylistId(url) !== pending) {
        sessionStorage.removeItem(PENDING_JUMP_KEY);
        return;
      }
      await waitForPanel(pending);
      startFromEnd();
    }

    // YouTube is a single-page app; this fires after every in-app navigation.
    ctx.addEventListener(document, 'yt-navigate-finish', () => {
      reverser.reset();
      syncBadge();
      void resumePendingJump();
    });

    const onMessage = (
      message: ContentRequest,
      _sender: unknown,
      sendResponse: (response: unknown) => void,
    ) => {
      if (message.type === 'get-status') sendResponse(getStatus());
      else if (message.type === 'start-from-end') sendResponse(startFromEnd());
    };
    browser.runtime.onMessage.addListener(onMessage);
    ctx.onInvalidated(() => browser.runtime.onMessage.removeListener(onMessage));

    syncBadge();
    void resumePendingJump();
  },
});
