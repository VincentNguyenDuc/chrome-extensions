import './style.css';
import type { ContentRequest, PlaylistStatus, StartFromEndResult } from '@/utils/messages';
import { setReversed } from '@/utils/reversed-playlists';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const message = $<HTMLParagraphElement>('message');
const controls = $<HTMLElement>('controls');
const title = $<HTMLSpanElement>('title');
const position = $<HTMLSpanElement>('position');
const reverse = $<HTMLInputElement>('reverse');
const startFromEnd = $<HTMLButtonElement>('start-from-end');
const error = $<HTMLParagraphElement>('error');

function showMessage(text: string) {
  message.textContent = text;
  message.hidden = false;
  controls.hidden = true;
}

function showError(text: string) {
  error.textContent = text;
  error.hidden = false;
}

async function send<T>(tabId: number, request: ContentRequest): Promise<T> {
  return browser.tabs.sendMessage(tabId, request) as Promise<T>;
}

async function init() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return showMessage('No active tab.');
  const tabId = tab.id;

  let status: PlaylistStatus | null;
  try {
    status = await send<PlaylistStatus | null>(tabId, { type: 'get-status' });
  } catch {
    const onYouTube = tab.url?.startsWith('https://www.youtube.com/') ?? false;
    return showMessage(
      onYouTube
        ? 'Reload this YouTube tab to activate the extension.'
        : 'Open a YouTube playlist, then click this icon again.',
    );
  }

  if (!status) return showMessage('Open a YouTube playlist, then click this icon again.');
  if (!status.reversible) return showMessage("Mixes are endless, so they can't be reversed.");

  const { playlistId } = status;
  title.textContent = status.title ?? `Playlist ${playlistId}`;
  if (status.current !== null && status.total !== null) {
    position.textContent = `Video ${status.current} of ${status.total}`;
  }
  reverse.checked = status.reversed;
  controls.hidden = false;

  reverse.addEventListener('change', () => {
    void setReversed(playlistId, reverse.checked);
  });

  startFromEnd.addEventListener('click', async () => {
    startFromEnd.disabled = true;
    error.hidden = true;
    await setReversed(playlistId, true);
    reverse.checked = true;
    const result = await send<StartFromEndResult>(tabId, { type: 'start-from-end' }).catch(
      (): StartFromEndResult => ({ ok: false, error: 'Lost connection to the tab. Reload it.' }),
    );
    if (result.ok) {
      window.close();
    } else {
      showError(result.error);
      startFromEnd.disabled = false;
    }
  });
}

void init();
