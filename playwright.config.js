import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 2,
  reporter: 'list',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', channel: process.env.MINDMAP_CHROMIUM_CHANNEL || undefined } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
