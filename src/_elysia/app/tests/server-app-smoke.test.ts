/**
 * End-to-end smoke coverage for the assembled operator app: every route module
 * is wired on `createServerApp`, auth gates the protected surface, the cookie
 * exchange authenticates, and the evidence routes stay read-only and contained.
 */
import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServerApp } from '../src/app.ts';
import { signOperatorToken } from '../src/auth/token.ts';
import {
  createLogger,
  createManagedRun,
  createRun,
  loadCatalogBundle,
  loadSettings,
  VERSION,
} from '../src/benchmark.ts';
import type { ServerContext } from '../src/context.ts';
import { JobRunner } from '../src/jobs/runner.ts';
import { ProviderKeyStore } from '../src/provider-keys.ts';
import { encodeRunRef } from '../src/run-ref.ts';
import { ServerSettingsStore } from '../src/server-settings.ts';
import { SessionManager } from '../src/sessions/manager.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#server-app-smoke]]
const SECRET = 'smoke-test-operator-secret-0123456789';
const BASE = 'http://127.0.0.1:4310';

function makeRequest(
  path: string,
  init: {
    readonly method?: string;
    readonly headers?: Record<string, string>;
    readonly body?: string;
  } = {},
): Request {
  const headers = new Headers(init.headers);
  headers.set('host', '127.0.0.1:4310');
  return new Request(`${BASE}${path}`, {
    method: init.method ?? 'GET',
    headers,
    ...(init.body === undefined ? {} : { body: init.body }),
  });
}

async function buildApp(dataDir: string) {
  const catalog = await loadCatalogBundle();
  const settings = loadSettings({
    FARMBENCH_DATA_DIR: dataDir,
    FARMBENCH_LOG_LEVEL: 'error',
  });
  const providerKeys = await ProviderKeyStore.open(dataDir, {});
  const serverSettings = await ServerSettingsStore.open(dataDir, settings, {});
  const jobs = new JobRunner({
    dataDir,
    maxConcurrent: 1,
    maxQueued: 1,
    environment: () => ({}),
  });
  const sessions = new SessionManager({
    context: {
      get settings() {
        return settings;
      },
      dataDir,
      catalog,
    },
    maxSessions: 1,
  });
  const context: ServerContext = {
    get settings() {
      return settings;
    },
    dataDir,
    catalog,
    providerKeys,
    serverSettings,
    jobs,
    sessions,
    logger: createLogger({ level: 'error' }),
    startedAt: Date.now(),
    version: VERSION,
    host: '127.0.0.1',
    port: 4310,
    dev: false,
    apiOnly: true,
    webDistDir: join(dataDir, 'no-web-dist'),
    metrics: { sseClients: 0, sessions: 0 },
  };
  const app = await createServerApp(context, {
    tokenSecret: SECRET,
    sessionIdleTimeoutMs: 60_000,
  });
  return { app, catalog };
}

async function jsonOf(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

describe('assembled operator server app', () => {
  test('health is public, protected routes need a token, and the exchange issues a cookie', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'farmbench-smoke-'));
    try {
      const { app } = await buildApp(dataDir);

      const health = await app.handle(makeRequest('/api/health'));
      expect(health.status).toBe(200);
      expect((await jsonOf(health))['kind']).toBe('api_ok');

      const denied = await app.handle(makeRequest('/api/config'));
      expect(denied.status).toBe(401);
      const deniedBody = await jsonOf(denied);
      expect(deniedBody['kind']).toBe('api_error');
      expect(deniedBody['code']).toBe('UNAUTHORIZED');
      expect(typeof deniedBody['requestId']).toBe('string');

      const bearer = await signOperatorToken(SECRET, 600);
      const exchange = await app.handle(
        makeRequest('/api/auth/session', {
          method: 'POST',
          headers: { authorization: `Bearer ${bearer}` },
        }),
      );
      expect(exchange.status).toBe(200);
      const setCookie = exchange.headers.get('set-cookie') ?? '';
      expect(setCookie).toContain('HttpOnly');
      const cookie = setCookie.split(';')[0] ?? '';
      expect(cookie.length).toBeGreaterThan(0);

      const replay = await app.handle(
        makeRequest('/api/auth/session', {
          method: 'POST',
          headers: { authorization: `Bearer ${bearer}` },
        }),
      );
      expect(replay.status).toBe(401);

      const allowed = await app.handle(
        makeRequest('/api/config', { headers: { cookie } }),
      );
      expect(allowed.status).toBe(200);
      expect((await jsonOf(allowed))['kind']).toBe('api_ok');
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  });

  test('config masks a stored provider key and validation errors stay bounded', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'farmbench-smoke-'));
    try {
      const { app } = await buildApp(dataDir);
      const bearer = await signOperatorToken(SECRET, 600);
      const exchange = await app.handle(
        makeRequest('/api/auth/session', {
          method: 'POST',
          headers: { authorization: `Bearer ${bearer}` },
        }),
      );
      const cookie =
        (exchange.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
      const rawKey = 'sk-smoke-secret-key-9876';
      const stored = await app.handle(
        makeRequest('/api/config/provider-keys/openrouter', {
          method: 'PUT',
          headers: { cookie, 'content-type': 'application/json' },
          body: JSON.stringify({ key: rawKey }),
        }),
      );
      expect(stored.status).toBe(200);
      expect(await stored.text()).not.toContain(rawKey);

      const config = await app.handle(
        makeRequest('/api/config', { headers: { cookie } }),
      );
      const text = await config.text();
      expect(text).not.toContain(rawKey);
      expect(text).toContain('****9876');

      const invalid = await app.handle(
        makeRequest('/api/jobs', {
          method: 'POST',
          headers: { cookie, 'content-type': 'application/json' },
          body: JSON.stringify({ kind: 'not-a-kind' }),
        }),
      );
      expect(invalid.status).toBe(400);
      const invalidBody = await jsonOf(invalid);
      expect(invalidBody['code']).toBe('BAD_REQUEST');
      const details = invalidBody['details'] as
        | { readonly fields?: readonly unknown[] }
        | undefined;
      expect(Array.isArray(details?.fields)).toBe(true);
      expect((details?.fields ?? []).length).toBeLessThanOrEqual(10);
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  });

  test('evidence and job routes answer without leaking secrets or leaving the data dir', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'farmbench-smoke-'));
    try {
      const { app } = await buildApp(dataDir);
      const bearer = await signOperatorToken(SECRET, 600);
      const exchange = await app.handle(
        makeRequest('/api/auth/session', {
          method: 'POST',
          headers: { authorization: `Bearer ${bearer}` },
        }),
      );
      const cookie =
        (exchange.headers.get('set-cookie') ?? '').split(';')[0] ?? '';

      const runs = await app.handle(
        makeRequest('/api/runs?limit=5', { headers: { cookie } }),
      );
      expect(runs.status).toBe(200);

      const badRef = await app.handle(
        makeRequest('/api/runs/..%2Fescape', { headers: { cookie } }),
      );
      expect(badRef.status).toBe(400);
      expect((await jsonOf(badRef))['code']).toBe('BAD_REQUEST');

      const missing = await app.handle(
        makeRequest(
          `/api/runs/${encodeURIComponent(
            encodeRunRef({
              provider: 'human',
              modelKey: 'manual',
              runId: 'absent',
            }),
          )}`,
          { headers: { cookie } },
        ),
      );
      expect(missing.status).toBe(404);
      expect((await jsonOf(missing))['code']).toBe('NOT_FOUND');

      const lenses = await app.handle(
        makeRequest('/api/reference/lenses', { headers: { cookie } }),
      );
      expect(lenses.status).toBe(200);
      expect((await jsonOf(lenses))['kind']).toBe('api_ok');

      const jobs = await app.handle(
        makeRequest('/api/jobs', { headers: { cookie } }),
      );
      expect(jobs.status).toBe(200);
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  });

  test('compare hides both seeds and mismatch reports stay outside the run directory', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'farmbench-smoke-'));
    try {
      const { app, catalog } = await buildApp(dataDir);
      const seedLeft = 'compare-seed-left-001';
      const seedRight = 'compare-seed-right-002';
      const leftState = await createRun({ seed: seedLeft, catalog });
      const rightState = await createRun({ seed: seedRight, catalog });
      const leftRef = encodeRunRef({
        provider: 'human',
        modelKey: 'manual',
        runId: 'left-run',
      });
      const rightRef = encodeRunRef({
        provider: 'human',
        modelKey: 'manual',
        runId: 'right-run',
      });
      for (const [runId, seed, run] of [
        ['left-run', seedLeft, leftState],
        ['right-run', seedRight, rightState],
      ] as const) {
        const opened = await createManagedRun(
          { dataDir },
          {
            provider: 'human',
            modelKey: 'manual',
            runId,
            seed,
            catalogHash: run.catalogHash,
            state: run.state,
            catalog,
          },
        );
        await opened.close();
      }

      const bearer = await signOperatorToken(SECRET, 600);
      const exchange = await app.handle(
        makeRequest('/api/auth/session', {
          method: 'POST',
          headers: { authorization: `Bearer ${bearer}` },
        }),
      );
      const cookie =
        (exchange.headers.get('set-cookie') ?? '').split(';')[0] ?? '';

      const compare = await app.handle(
        makeRequest(
          `/api/compare?left=${encodeURIComponent(leftRef)}&right=${encodeURIComponent(rightRef)}`,
          { headers: { cookie } },
        ),
      );
      expect(compare.status).toBe(200);
      const compareText = await compare.text();
      expect(compareText).not.toContain(seedLeft);
      expect(compareText).not.toContain(seedRight);
      const compareBody = JSON.parse(compareText) as {
        readonly data: { readonly sameSeed: boolean };
      };
      expect(compareBody.data.sameSeed).toBe(false);

      const report = await app.handle(
        makeRequest(
          `/api/runs/${encodeURIComponent(leftRef)}/mismatch-report`,
          {
            method: 'POST',
            headers: { cookie, 'content-type': 'application/json' },
            body: JSON.stringify({
              findingId: 'F-1',
              title: 'Smoke mismatch',
              detail: 'written outside the run directory',
            }),
          },
        ),
      );
      expect(report.status).toBe(200);
      const reportBody = await jsonOf(report);
      const runDir = join(dataDir, 'runs', 'human', 'manual', 'left-run');
      expect(existsSync(join(runDir, 'mismatch-reports'))).toBe(false);
      const reportRoot = join(
        dataDir,
        'mismatch-reports',
        'human',
        'manual',
        'left-run',
      );
      expect(existsSync(reportRoot)).toBe(true);
      const names = await readdir(reportRoot);
      const reportData = reportBody['data'] as
        | { readonly receiptId?: string }
        | undefined;
      expect(names).toContain(`${String(reportData?.receiptId)}.json`);
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  }, 60_000);
});
