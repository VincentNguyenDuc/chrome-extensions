# Reverse Playlist for YouTube

Watch a YouTube playlist backwards, from the last video to the first.

## Use it

1. Open a playlist on YouTube (a video playing from a playlist, or the `/playlist?list=…` page).
2. Click the extension icon:
   - **Start from the last video**: turns reverse on and jumps to the end of the playlist.
   - **Play this playlist in reverse**: turns reverse on/off from the current video.
3. When a video ends, the previous one in the playlist plays.
4. The player's **Next** button (and Shift+N) goes to the previous video in the list; **Previous**
   (and Shift+P) goes to the next one.

Reverse mode is remembered per playlist. Tabs playing a reversed playlist show a red **REV** badge.

## How it works

A content script on `www.youtube.com` watches the main `<video>`:

- About half a second before the end, it clicks the previous item in the playlist panel
  (a normal in-app navigation, just like clicking it yourself).
- It listens for `ended` in the capture phase and stops it from reaching YouTube's player, so
  YouTube's autoplay doesn't move forward.
- Clicks on the player's Next/Previous buttons and Shift+N/Shift+P are intercepted in the capture
  phase (before YouTube sees them) and sent the other way.
- Ads and looping videos are ignored.

All YouTube DOM selectors are in [`utils/youtube-dom.ts`](utils/youtube-dom.ts). If YouTube
changes its markup, that's the file to fix.

## Limitations

- Mixes (`list=RD…`) are endless auto-generated lists and can't be reversed.
- If shuffle is on, "previous" follows the playlist order, not the shuffle order.
- Long playlists (200+ videos) only load part of the list at a time. "Start from the last video"
  jumps to the furthest loaded video and repeats until it reaches the end, so it can take a few hops.
- **Known issue:** at the end of video #1, YouTube still continues to video #2.
- The player's Next/Previous hover previews still show YouTube's (forward) video.
- The last ~0.5s of each video is skipped (that's the window the extension acts in).

## Develop

```sh
npm run dev   -w extensions/youtube-reverse-playlist
npm run build -w extensions/youtube-reverse-playlist   # → .output/chrome-mv3/
npm run zip   -w extensions/youtube-reverse-playlist
npm test      -w extensions/youtube-reverse-playlist
```

### Manual test checklist

Unit tests run against a copy of YouTube's markup, so check on real YouTube after changes:

- [ ] Open a playlist video, enable reverse, then seek near the end: the previous video plays.
- [ ] With an ad playing before the video, reverse doesn't fire on the ad.
- [ ] On video #1, playback stops at the end instead of going to #2.
- [ ] Player Next button / Shift+N go to the previous video; Previous / Shift+P go to the next one.
- [ ] "Start from the last video" from a watch page and from a `/playlist` page.
- [ ] REV badge appears/disappears when toggling, and on navigating to another playlist.
