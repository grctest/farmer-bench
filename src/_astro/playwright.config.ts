import { defineConfig } from '@playwright/test';

/**
 * Browser verification for the dashboard. The Elysia app serves the built web
 * client and the API on one origin, so a single web server is enough; it runs
 * against an isolated data directory so real farm data is never touched.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4310',
    trace: 'off',
    screenshot: 'only-on-failure',
    viewport: { width: 1440, height: 900 },
    // Chromium runs as root in the dev container and Docker's /dev/shm is
    // tiny; keep the process tree small and off shared memory.
    launchOptions: {
      args: [
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--renderer-process-limit=1',
      ],
    },
  },
  webServer: {
    command: 'bun src/index.ts --no-open --data-dir /tmp/farmbench-e2e',
    cwd: '../_elysia/app',
    url: 'http://127.0.0.1:4310/api/health',
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
