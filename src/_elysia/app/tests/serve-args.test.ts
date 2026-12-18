import { describe, expect, test } from 'bun:test';
import { parseServeArgs } from '../src/serve-args.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#serve-args]]
describe('serve argument parsing', () => {
  test('uses localhost defaults', () => {
    expect(parseServeArgs([])).toEqual({
      port: 4310,
      host: '127.0.0.1',
      noOpen: false,
      apiOnly: false,
      dev: false,
      help: false,
      tokenTtlSeconds: 604_800,
      sessionIdleTimeoutSeconds: 604_800,
      secureCookies: false,
    });
  });

  test('parses flags with values', () => {
    const token = 'x'.repeat(32);
    const options = parseServeArgs([
      '--port',
      '5000',
      '--host',
      'localhost',
      '--data-dir',
      '/tmp/data',
      '--token',
      token,
      '--api-only',
      '--token-ttl',
      '24',
      '--session-idle',
      '48',
      '--secure-cookies',
    ]);
    expect(options.port).toBe(5000);
    expect(options.host).toBe('localhost');
    expect(options.dataDir).toBe('/tmp/data');
    expect(options.token).toBe(token);
    expect(options.apiOnly).toBe(true);
    expect(options.tokenTtlSeconds).toBe(86_400);
    expect(options.sessionIdleTimeoutSeconds).toBe(172_800);
    expect(options.secureCookies).toBe(true);
  });

  test('rejects a token shorter than the minimum', () => {
    expect(() => parseServeArgs(['--token', 'too-short'])).toThrow();
  });

  test('rejects an unknown flag', () => {
    expect(() => parseServeArgs(['--shell'])).toThrow();
  });

  test('rejects a non-numeric port', () => {
    expect(() => parseServeArgs(['--port', 'abc'])).toThrow();
  });

  test('rejects an out-of-range port', () => {
    expect(() => parseServeArgs(['--port', '70000'])).toThrow();
  });

  test('rejects a missing value', () => {
    expect(() => parseServeArgs(['--port'])).toThrow();
  });
});
