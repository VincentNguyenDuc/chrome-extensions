import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifest: {
    name: 'Extension Template',
    description: 'Extension Template',
    permissions: ['storage'],
  },
});
