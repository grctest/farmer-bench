import { describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import {
  clearedOperatorCookie,
  OPERATOR_COOKIE,
  operatorCookie,
  parseCookieHeader,
} from '../src/auth/cookies.ts';
import { OperatorSessionStore } from '../src/auth/operator-sessions.ts';
import { signOperatorToken } from '../src/auth/token.ts';
import { securityPlugin } from '../src/plugins/security.ts';
import { createAuthRoutes } from '../src/routes/auth.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#operator-auth]]
const SECRET = 'test-operator-secret';
const BASE = 'http://127.0.0.1:4310';

function buildApp(
  options: {
    idleTimeoutMs?: number;
    now?: () => number;
    tokenEnabled?: boolean;
  } = {},
) {
  const idleTimeoutMs = options.idleTimeoutMs ?? 60_000;
  const sessions = new OperatorSessionStore({
    idleTimeoutMs,
    now: options.now ?? (() => Date.now()),
  });
  const tokenEnabled = options.tokenEnabled ?? true;
  const app = new Elysia()
    .use(
      securityPlugin({
        host: '127.0.0.1',
        port: 4310,
        dev: false,
        sessions,
        ...(tokenEnabled ? { tokenSecret: SECRET } : {}),
      }),
    )
    .use(
      createAuthRoutes({
        sessions,
        tokenEnabled,
        idleTimeoutMs,
        secureCookies: false,
      }),
    )
    .get('/api/private', () => ({ ok: true }));
  return { app, sessions };
}

function request(path: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  headers.set('host', '127.0.0.1:4310');
  return new Request(`${BASE}${path}`, { ...init, headers });
}

async function bearer(): Promise<string> {
  return `Bearer ${await signOperatorToken(SECRET, 3_600)}`;
}

function cookieFrom(response: Response): string {
  return (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('operator cookies', () => {
  test('parses bounded cookie headers and ignores malformed entries', () => {
    expect(parseCookieHeader('a=1; b=two; broken; =empty')).toEqual({
      a: '1',
      b: 'two',
    });
    expect(parseCookieHeader(null)).toEqual({});
    expect(parseCookieHeader(`a=${'x'.repeat(9_000)}`)).toEqual({});
  });

  test('serializes HttpOnly, SameSite, path, age, and secure attributes', () => {
    const value = operatorCookie('session-id', {
      maxAgeSeconds: 60,
      secure: true,
    });
    expect(value).toContain(`${OPERATOR_COOKIE}=session-id`);
    expect(value).toContain('HttpOnly');
    expect(value).toContain('SameSite=Strict');
    expect(value).toContain('Path=/');
    expect(value).toContain('Max-Age=60');
    expect(value).toContain('Secure');
    expect(clearedOperatorCookie()).toContain('Max-Age=0');
  });
});

describe('operator session store', () => {
  test('creates, slides, revokes, and expires sessions', () => {
    let now = 1_000;
    const store = new OperatorSessionStore({
      idleTimeoutMs: 100,
      now: () => now,
    });
    const created = store.create();
    expect(created.id.length).toBeGreaterThan(20);
    expect(store.touch(created.id)?.expiresAt).toBe(1_100);
    now = 1_050;
    expect(store.touch(created.id)?.expiresAt).toBe(1_150);
    expect(store.touch('unknown')).toBeUndefined();
    store.delete(created.id);
    expect(store.touch(created.id)).toBeUndefined();
    const second = store.create();
    now = 2_000;
    expect(store.touch(second.id)).toBeUndefined();
    expect(store.size()).toBe(0);
  });

  test('caps the number of live sessions', () => {
    const store = new OperatorSessionStore({
      idleTimeoutMs: 10_000,
      maxSessions: 2,
      now: () => 1,
    });
    const first = store.create();
    store.create();
    store.create();
    expect(store.size()).toBe(2);
    expect(store.touch(first.id)).toBeUndefined();
  });
});

describe('operator auth routes', () => {
  test('rejects api requests without credentials', async () => {
    const { app } = buildApp();
    const response = await app.handle(request('/api/private'));
    expect(response.status).toBe(401);
  });

  test('exchanges a bearer token for an HttpOnly session cookie', async () => {
    const { app } = buildApp();
    const exchange = await app.handle(
      request('/api/auth/session', {
        method: 'POST',
        headers: { authorization: await bearer() },
      }),
    );
    expect(exchange.status).toBe(200);
    const header = exchange.headers.get('set-cookie') ?? '';
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Strict');
    expect(header).toContain('Path=/');
    expect(header).not.toContain('Max-Age');

    const cookie = cookieFrom(exchange);
    expect(cookie.length).toBeGreaterThan(OPERATOR_COOKIE.length + 10);
    expect(cookie).not.toContain('Bearer');
    const privateResponse = await app.handle(
      request('/api/private', { headers: { cookie } }),
    );
    expect(privateResponse.status).toBe(200);
  });

  test('still accepts bearer auth for non-browser clients', async () => {
    const { app } = buildApp();
    const response = await app.handle(
      request('/api/private', {
        headers: { authorization: await bearer() },
      }),
    );
    expect(response.status).toBe(200);
  });

  test('consumes the exchange token on first use', async () => {
    const { app } = buildApp();
    const authorization = await bearer();
    const first = await app.handle(
      request('/api/auth/session', {
        method: 'POST',
        headers: { authorization },
      }),
    );
    expect(first.status).toBe(200);
    const second = await app.handle(
      request('/api/auth/session', {
        method: 'POST',
        headers: { authorization },
      }),
    );
    expect(second.status).toBe(401);
    const privateResponse = await app.handle(
      request('/api/private', { headers: { authorization } }),
    );
    expect(privateResponse.status).toBe(401);
  });

  test('rejects and clears a tampered cookie', async () => {
    const { app } = buildApp();
    const response = await app.handle(
      request('/api/private', {
        headers: { cookie: `${OPERATOR_COOKIE}=forged-session` },
      }),
    );
    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  test('expires a session after the idle timeout', async () => {
    let now = 1_000;
    const { app } = buildApp({ idleTimeoutMs: 1_000, now: () => now });
    const exchange = await app.handle(
      request('/api/auth/session', {
        method: 'POST',
        headers: { authorization: await bearer() },
      }),
    );
    const cookie = cookieFrom(exchange);
    now = 3_000;
    const response = await app.handle(
      request('/api/private', { headers: { cookie } }),
    );
    expect(response.status).toBe(401);
  });

  test('logout revokes the session', async () => {
    const { app } = buildApp();
    const exchange = await app.handle(
      request('/api/auth/session', {
        method: 'POST',
        headers: { authorization: await bearer() },
      }),
    );
    const cookie = cookieFrom(exchange);
    const logout = await app.handle(
      request('/api/auth/session', { method: 'DELETE', headers: { cookie } }),
    );
    expect(logout.status).toBe(200);
    const after = await app.handle(
      request('/api/private', { headers: { cookie } }),
    );
    expect(after.status).toBe(401);
  });

  test('no-token mode requires no session', async () => {
    const { app } = buildApp({ tokenEnabled: false });
    const exchange = await app.handle(
      request('/api/auth/session', { method: 'POST' }),
    );
    expect(exchange.status).toBe(200);
    expect(exchange.headers.get('set-cookie')).toBeNull();
    const body = (await exchange.json()) as {
      data: { tokenRequired: boolean };
    };
    expect(body.data.tokenRequired).toBe(false);
    const response = await app.handle(request('/api/private'));
    expect(response.status).toBe(200);
  });
});
