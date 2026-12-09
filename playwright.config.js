// The Playwright spec checks the built site in a browser. `npm test` builds
// _site/ first; this only serves it.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { ...devices['Desktop Chrome'] },
  webServer: {
    command: 'node tests/serve.js',
    // The server picks a free port and prints it; Playwright stores it in
    // process.env.SITE_PORT, where the spec reads it.
    wait: { stdout: /localhost:(?<site_port>\d+)/ },
  },
});
