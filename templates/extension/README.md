# Extension Template

Extension Template

## Develop

```sh
npm run dev -w extensions/extension-template     # opens a browser with the extension loaded + HMR
npm run build -w extensions/extension-template   # production build → .output/chrome-mv3/
npm run zip -w extensions/extension-template     # Chrome Web Store zip → .output/*.zip
npm test -w extensions/extension-template
```

To load manually: `chrome://extensions` → enable Developer mode → **Load unpacked** →
select `.output/chrome-mv3` (or `.output/chrome-mv3-dev` while `dev` is running).

## Layout

- `entrypoints/` — background, popup, content scripts, options, etc. ([WXT entrypoints](https://wxt.dev/guide/essentials/entrypoints.html))
- `utils/` — shared code, auto-imported
- `assets/icon.svg` — the extension icon; all PNG sizes are generated from it at build time
- `public/` — static assets copied as-is
- `wxt.config.ts` — manifest fields and build config
