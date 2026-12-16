import { defineConfig, devices } from '@playwright/test';

/**
 * Browser proof for the guided action dialogs. It runs the Astro dev server
 * and a dev-only harness page, so it never needs a farm session or the API.
 * Kept separate from the dashboard e2e config, which runs the Elysia app.
 */
const baseURL = 'http://127.0.0.1:4321';

export default defineConfig({
  testDir: './e2e-dialogs',
  testMatch: '**/*.e2e.ts',
  outputDir: './test-results-dialogs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report-dialogs' }],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // Chromium runs as root in the dev container; Docker's /dev/shm is tiny.
    launchOptions: { args: ['--no-sandbox', '--disable-dev-shm-usage'] },
  },
  webServer: {
    command: 'PATH=/workspace/.bun/bin:$PATH bun run dev -- --host 127.0.0.1',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled' },
  },
  projects: [
    {
      name: 'desktop-light',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 900 },
        colorScheme: 'light',
      },
    },
    {
      name: 'mobile-light',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1,
        colorScheme: 'light',
      },
    },
    {
      name: 'desktop-dark',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 900 },
        colorScheme: 'dark',
      },
    },
  ],
});
