export const LIST = 'PLtest123';

export interface FixtureOptions {
  /** Indices (1-based) of items rendered in the panel. Defaults to 1..5. */
  indices?: number[];
  selected?: number;
  total?: number;
  ad?: boolean;
}

export const videoIdFor = (index: number) => `vid${index}`;

/** Minimal copy of YouTube's watch-page markup that our selectors rely on. */
export function renderWatchPage({
  indices = [1, 2, 3, 4, 5],
  selected,
  total = indices.length,
  ad = false,
}: FixtureOptions = {}): void {
  const rows = indices
    .map(
      (i) => `
      <ytd-playlist-panel-video-renderer ${i === selected ? 'selected' : ''}>
        <a id="wc-endpoint" href="/watch?v=${videoIdFor(i)}&list=${LIST}&index=${i}&pp=x">
          <span id="video-title">Video ${i}</span>
        </a>
      </ytd-playlist-panel-video-renderer>`,
    )
    .join('');

  document.body.innerHTML = `
    <ytd-watch-flexy>
      <div id="movie_player" class="html5-video-player ${ad ? 'ad-showing' : ''}">
        <video class="html5-main-video"></video>
        <div class="ytp-left-controls">
          <a class="ytp-prev-button ytp-button" href="/watch?v=prev&list=${LIST}"><svg></svg></a>
          <a class="ytp-next-button ytp-button" href="/watch?v=next&list=${LIST}"><svg></svg></a>
        </div>
      </div>
      <ytd-playlist-panel-renderer id="playlist">
        <div id="header-description">
          <h3><yt-formatted-string class="title">My Playlist</yt-formatted-string></h3>
          <div id="publisher-container">
            <span class="index-message">${selected ?? 1} / ${total}</span>
          </div>
        </div>
        <div id="items">${rows}</div>
      </ytd-playlist-panel-renderer>
    </ytd-watch-flexy>`;
}

export function watchUrl(index: number, { withIndex = true } = {}): URL {
  const url = new URL(`https://www.youtube.com/watch?v=${videoIdFor(index)}&list=${LIST}`);
  if (withIndex) url.searchParams.set('index', String(index));
  return url;
}

/** Records clicks on playlist links instead of letting happy-dom navigate. */
export function recordClicks(signal: AbortSignal): string[] {
  const clicked: string[] = [];
  document.addEventListener(
    'click',
    (event) => {
      const anchor = (event.target as Element).closest('a');
      if (!anchor) return;
      event.preventDefault();
      clicked.push(anchor.getAttribute('href') ?? '');
    },
    { signal },
  );
  return clicked;
}
