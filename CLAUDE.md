# chrome-extensions

Monorepo of independent Chrome extensions (Manifest V3), one per folder in `extensions/`.
npm workspaces; each extension is built with WXT (https://wxt.dev).

## Commands

- New extension: `npm run new -- <kebab-name> [--title "Name"]` (copies `templates/extension/`, runs `npm install`)
- Per extension: `npm run <dev|build|zip|test|typecheck> -w extensions/<name>`
- Whole repo: `npm run check` (lint + typecheck + test). Run this before calling work done.
- Format: `npm run format` (Biome; single quotes, 2 spaces, width 100)

## Conventions

- Each extension is self-contained: no imports across `extensions/*` folders. If code needs sharing,
  propose a `packages/` workspace first.
- Icon: edit `assets/icon.svg`; `@wxt-dev/auto-icons` generates the PNG sizes (greyscale in dev builds).
- Manifest fields go in `wxt.config.ts` (`manifest: {...}`), not a hand-written manifest.json. Version comes
  from the extension's `package.json`.
- WXT auto-imports `browser`, `storage`, `defineBackground`, `defineContentScript`, and everything in
  `utils/`, `hooks/`, `composables/`. `.wxt/` holds the generated types (`wxt prepare`, run on postinstall).
- Use `browser.*` (WXT's promise-based wrapper), not `chrome.*`.
- Ask for the fewest permissions possible; prefer `activeTab` and optional permissions over broad host permissions.
- Tests: Vitest with `WxtVitest()` plugin; use `fakeBrowser` from `wxt/testing/fake-browser` and `fakeBrowser.reset()` in `beforeEach`.
- When changing the template, keep it building: it is a workspace and runs in CI.
- TypeScript is v7 (native `tsc`); there is no `tsserver.js` in `node_modules/typescript/lib`.
