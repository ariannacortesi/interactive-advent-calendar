import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e', fullyParallel: false, workers: 1, timeout: 60000,
  expect: { timeout: 10000 }, reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:5174', channel: process.platform === 'win32' ? 'msedge' : undefined, headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce', trace: 'retain-on-failure' },
  webServer: { command: 'node --import tsx scripts/e2e-server.ts', url: 'http://127.0.0.1:5174', reuseExistingServer: false, timeout: 60000 },
});
