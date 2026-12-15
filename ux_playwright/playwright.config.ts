import { defineConfig } from '@playwright/test';

/**
 * UX acceptance suite constructed from `gameplay_ux_prompts/`.
 *
 * Every spec mirrors one prompt file and lives under `specs/`, keeping the
 * prompt library's folder shape. The Elysia app serves the built web client
 * and the API on one origin, so a single web server is enough; it runs
 * against an isolated data directory so real farm data is never touched.
 */
export default defineConfig({
  testDir: './specs',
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
    // Chromium runs as root in the dev container; keep its process tree small.
    launchOptions: {
      args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1'],
    },
  },
  webServer: {
    command:
      'PATH=/workspace/.bun/bin:$PATH bun src/index.ts --no-open --data-dir /tmp/farmbench-ux-e2e',
    cwd: '../src/_elysia/app',
    url: 'http://127.0.0.1:4310/api/health',
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
