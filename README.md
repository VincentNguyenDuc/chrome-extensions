# chrome-extensions

A monorepo of Chrome extensions. Each folder in [`extensions/`](extensions/) is a complete, independently
buildable extension, built with [WXT](https://wxt.dev) (Vite, TypeScript, Manifest V3).

## Setup

Requires Node 22+ (see `.nvmrc`).

```sh
npm install
```

## Create an extension

```sh
npm run new -- my-extension                       # title defaults to "My Extension"
npm run new -- my-extension --title "Tab Tamer"
```

This copies [`templates/extension`](templates/extension/) into `extensions/my-extension/` and installs it.

## Work on an extension

```sh
npm run dev   -w extensions/my-extension   # opens a browser with the extension loaded, with HMR
npm run build -w extensions/my-extension   # → extensions/my-extension/.output/chrome-mv3/
npm run zip   -w extensions/my-extension   # → .output/<name>-<version>-chrome.zip, for the Chrome Web Store
npm test      -w extensions/my-extension
```

To load a build manually: `chrome://extensions` → enable **Developer mode** → **Load unpacked** →
pick the `.output/chrome-mv3` folder.

## Repo-wide commands

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `npm run check`     | Lint + typecheck + test everything (what CI runs) |
| `npm run lint`      | Biome lint + format check                         |
| `npm run format`    | Auto-fix lint and formatting                      |
| `npm run typecheck` | `tsc --noEmit` in every extension                 |
| `npm test`          | Vitest in every extension                         |
| `npm run build`     | Build every extension                             |
| `npm run zip`       | Zip every extension                               |

## Layout

```
extensions/<name>/     one complete extension per folder (npm workspace)
templates/extension/   scaffold used by `npm run new` (also built in CI, so it stays healthy)
scripts/               repo tooling
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests, and zips every extension on push/PR,
uploading the zips as build artifacts.
