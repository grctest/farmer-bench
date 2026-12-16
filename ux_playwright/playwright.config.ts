import { defineConfig } from '@playwright/test';

/**
 * UX acceptance suite constructed from `gameplay_ux_prompts/`.
 *
 * Every spec mirrors one prompt file and lives under `specs/`, keeping the
 * prompt library's folder shape. The Elysia app serves the built web client
 * and the API on one origin, so a single web server is enough; it runs
 * against an isolated data directory so real farm data is never touched.
 *
 * Everything that decides *which* server the suite talks to is an env var so
 * one config serves ad-hoc runs, CI and the long campaign runner:
 *
 * - `UX_E2E_PORT` / `UX_E2E_HOST` - origin (default 127.0.0.1:4316; the
 *   `src/_astro` dashboard suite owns 4310, so the two never collide)
 * - `UX_E2E_DATA_DIR` - server data directory (default /tmp/farmbench-ux-e2e)
 * - `UX_E2E_EXTERNAL_SERVER=1` - do not start a server; use the one already
 *   running (the campaign runner starts exactly one and passes this)
 * - `UX_E2E_OUTPUT_DIR` - where failure artifacts land
 * - `UX_E2E_GLOBAL_TIMEOUT_MS` - hard cap for one invocation (campaign chunks)
 *
 * Stability notes (Docker Desktop has crashed on this suite before):
 * - one worker, no parallelism: one Chromium process tree at a time;
 * - `--disable-dev-shm-usage`: Docker's /dev/shm is 64 MB and renderers
 *   crash when it fills up;
 * - traces and videos stay off, screenshots only on failure;
 * - a wedged invocation is bounded by action/navigation timeouts and the
 *   optional global timeout instead of hanging forever.
 */
const host = process.env['UX_E2E_HOST'] ?? '127.0.0.1';
const port = Number(process.env['UX_E2E_PORT'] ?? 4316);
const dataDir = process.env['UX_E2E_DATA_DIR'] ?? '/tmp/farmbench-ux-e2e';
const externalServer = process.env['UX_E2E_EXTERNAL_SERVER'] === '1';
const baseURL = `http://${host}:${port}`;

const quote = (value: string): string => JSON.stringify(value);

/**
 * One server, started and stopped by Playwright, against a per-run data
 * directory. The command redirects its own output to a log file so a server
 * crash leaves evidence instead of disappearing into an ignored pipe.
 */
const webServer = {
  command: [
    `mkdir -p ${quote(dataDir)} &&`,
    'PATH=/workspace/.bun/bin:$PATH',
    'exec bun src/index.ts --no-open',
    `--host ${quote(host)} --port ${String(port)}`,
    `--data-dir ${quote(dataDir)}`,
    `>> ${quote(`${dataDir}/server.log`)} 2>&1`,
  ].join(' '),
  cwd: '../src/_elysia/app',
  url: `${baseURL}/api/health`,
  // Never attach to a server this config did not start: a leftover server
  // from an old attempt may serve a stale build or a different data dir.
  reuseExistingServer: process.env['UX_E2E_REUSE_SERVER'] === '1',
  timeout: 180_000,
  stdout: 'ignore',
  stderr: 'ignore',
  gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
} as const;

export default defineConfig({
  testDir: './specs',
  testMatch: '**/*.e2e.ts',
  outputDir: process.env['UX_E2E_OUTPUT_DIR'] ?? './test-results',
  timeout: Number(process.env['UX_E2E_TEST_TIMEOUT_MS'] ?? 120_000),
  expect: { timeout: 20_000 },
  globalTimeout: Number(process.env['UX_E2E_GLOBAL_TIMEOUT_MS'] ?? 0),
  fullyParallel: false,
  workers: 1,
  retries: Number(process.env['UX_E2E_RETRIES'] ?? 0),
  forbidOnly: false,
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure',
    viewport: { width: 1440, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
    serviceWorkers: 'block',
    launchOptions: {
      timeout: 60_000,
      // Chromium runs as root in the dev container; keep its process tree
      // small and stop it from touching shared memory it cannot afford.
      args: [
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--renderer-process-limit=1',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-default-apps',
        '--disable-sync',
        '--mute-audio',
        '--no-first-run',
        '--disable-features=Translate,MediaRouter,OptimizationHints',
      ],
    },
  },
  ...(externalServer ? {} : { webServer }),
});
