import { describe, expect, test } from 'bun:test';
import {
  createOperatorSession,
  fragmentToken,
  OperatorSessionError,
} from '../src/api/operator-session.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#operator-session]]
interface RecordedCall {
  readonly url: string;
  readonly init: RequestInit | undefined;
}

function recordingFetch(responses: readonly Response[] = []): {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  calls: RecordedCall[];
} {
  const calls: RecordedCall[] = [];
  let index = 0;
  return {
    calls,
    fetch: async (url, init) => {
      calls.push({ url, init });
      const response = responses[index];
      index += 1;
      return (
        response ??
        new Response(JSON.stringify({ data: { idleTimeoutSeconds: 3_600 } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );
    },
  };
}

describe('operator session exchange', () => {
  test('extracts only the token fragment', () => {
    expect(fragmentToken('#token=abc')).toBe('abc');
    expect(fragmentToken('#other=1')).toBeUndefined();
    expect(fragmentToken('')).toBeUndefined();
  });

  test('exchanges the fragment once and never stores it', async () => {
    const { fetch, calls } = recordingFetch();
    const replaced: string[] = [];
    const session = createOperatorSession({
      fetch,
      location: {
        hash: '#token=secret-token',
        pathname: '/ai',
        search: '?x=1',
      },
      replaceUrl: (url) => replaced.push(url),
      setInterval: () => 'timer',
      clearInterval: () => undefined,
    });
    await session.ensure();
    await session.ensure();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('/api/auth/session');
    expect(calls[0]?.init?.method).toBe('POST');
    expect(new Headers(calls[0]?.init?.headers).get('authorization')).toBe(
      'Bearer secret-token',
    );
    expect(replaced).toEqual(['/ai?x=1']);
  });

  test('does nothing without a fragment token', async () => {
    const { fetch, calls } = recordingFetch();
    const session = createOperatorSession({
      fetch,
      location: { hash: '', pathname: '/ai', search: '' },
      replaceUrl: () => undefined,
    });
    await session.ensure();
    expect(calls).toHaveLength(0);
  });

  test('keeps the session alive without resending the bearer token', async () => {
    const { fetch, calls } = recordingFetch();
    let keepalive: (() => void) | undefined;
    let intervalMs = 0;
    const session = createOperatorSession({
      fetch,
      location: { hash: '#token=secret-token', pathname: '/', search: '' },
      replaceUrl: () => undefined,
      setInterval: (handler, ms) => {
        keepalive = handler;
        intervalMs = ms;
        return 'timer';
      },
      clearInterval: () => undefined,
    });
    await session.ensure();
    expect(intervalMs).toBe(1_200_000);
    keepalive?.();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toHaveLength(2);
    expect(calls[1]?.init?.method).toBeUndefined();
    expect(
      new Headers(calls[1]?.init?.headers).get('authorization'),
    ).toBeNull();
    expect(calls[1]?.init?.credentials).toBe('same-origin');
  });

  test('retries after a failed exchange but keeps one success', async () => {
    const unauthorized = new Response('{}', { status: 401 });
    const { fetch, calls } = recordingFetch([unauthorized]);
    const replaced: string[] = [];
    const session = createOperatorSession({
      fetch,
      location: { hash: '#token=secret-token', pathname: '/', search: '' },
      replaceUrl: (url) => replaced.push(url),
    });
    let failure: unknown;
    try {
      await session.ensure();
    } catch (error) {
      failure = error;
    }
    expect(failure).toBeInstanceOf(OperatorSessionError);
    expect(replaced).toEqual([]);
    await session.ensure();
    expect(calls).toHaveLength(2);
    expect(replaced).toEqual(['/']);
  });

  test('logout cancels keepalive and deletes the session', async () => {
    const { fetch, calls } = recordingFetch();
    let cleared: unknown;
    const session = createOperatorSession({
      fetch,
      location: { hash: '#token=secret-token', pathname: '/', search: '' },
      replaceUrl: () => undefined,
      setInterval: () => 'timer',
      clearInterval: (handle) => {
        cleared = handle;
      },
    });
    await session.ensure();
    await session.end();
    expect(cleared).toBe('timer');
    expect(calls[1]?.init?.method).toBe('DELETE');
  });
});
