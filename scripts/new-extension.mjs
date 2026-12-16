#!/usr/bin/env node
// Scaffold a new extension from templates/extension.
// Usage: npm run new -- <name> [--title "Display Name"] [--no-install]

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = resolve(import.meta.dirname, '..');
const templateDir = join(root, 'templates', 'extension');
const SKIP = new Set(['node_modules', '.output', '.wxt']);
const TEMPLATE_NAME = 'extension-template';
const TEMPLATE_TITLE = 'Extension Template';
const FILES_WITH_PLACEHOLDERS = [
  'package.json',
  'wxt.config.ts',
  'README.md',
  'entrypoints/popup/index.html',
  'assets/icon.svg',
];

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    title: { type: 'string' },
    'no-install': { type: 'boolean', default: false },
  },
});

const name = positionals[0];
if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
  console.error('Usage: npm run new -- <kebab-case-name> [--title "Display Name"] [--no-install]');
  process.exit(1);
}

const title =
  values.title ??
  name
    .split('-')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');

const targetDir = join(root, 'extensions', name);
if (existsSync(targetDir)) {
  console.error(`extensions/${name} already exists.`);
  process.exit(1);
}

cpSync(templateDir, targetDir, {
  recursive: true,
  filter: (src) => !SKIP.has(basename(src)),
});

for (const file of FILES_WITH_PLACEHOLDERS) {
  const path = join(targetDir, file);
  if (!existsSync(path)) continue;
  const content = readFileSync(path, 'utf8')
    .replaceAll(TEMPLATE_NAME, name)
    .replaceAll(TEMPLATE_TITLE, title);
  writeFileSync(path, content);
}

console.log(`Created ${relative(root, targetDir)} ("${title}")`);

if (!values['no-install']) {
  const result = spawnSync('npm', ['install'], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`
Next steps:
  npm run dev -w extensions/${name}     # dev mode with HMR
  npm run build -w extensions/${name}   # production build
  npm run zip -w extensions/${name}     # Chrome Web Store zip
`);
