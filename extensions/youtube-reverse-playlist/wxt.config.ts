import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/auto-icons'],
  autoIcons: {
    baseIconPath: 'assets/icon.svg',
  },
  manifest: {
    name: 'Reverse Playlist for YouTube',
    description: 'Watch any YouTube playlist backwards, from the last video to the first.',
    // activeTab: lets the popup read the current tab's URL to give better hints.
    permissions: ['storage', 'activeTab'],
  },
});
