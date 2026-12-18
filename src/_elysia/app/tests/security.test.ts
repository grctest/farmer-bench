import { describe, expect, test } from 'bun:test';
import { Type } from '@sinclair/typebox';
import { ApiError } from '../src/errors.ts';
import { parseHostHeader, validateOrigin } from '../src/plugins/security.ts';
import { jsonBodyTransform } from '../src/request.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#security]]
const options = { host: '127.0.0.1', port: 4310, dev: false };

function request(init: {
  url?: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}): Request {
  return new Request(init.url ?? 'http://127.0.0.1:4310/api/jobs', {
    method: init.method ?? 'GET',
    ...(init.headers === undefined ? {} : { headers: init.headers }),
    ...(init.body === undefined ? {} : { body: init.body }),
  });
}

function codeOf(run: () => unknown): string | undefined {
  try {
    run();
    return undefined;
  } catch (error) {
    return error instanceof ApiError ? error.code : 'NOT_API_ERROR';
  }
}

describe('host header parsing', () => {
  test('parses host and port', () => {
    expect(parseHostHeader('127.0.0.1:4310')).toEqual({
      hostname: '127.0.0.1',
      port: '4310',
    });
  });

  test('parses an IPv6 literal', () => {
    expect(parseHostHeader('[::1]:4310')).toEqual({
      hostname: '::1',
      port: '4310',
    });
  });

  test('parses a bare host', () => {
    expect(parseHostHeader('localhost')).toEqual({ hostname: 'localhost' });
  });

  test('rejects empty and malformed values', () => {
    expect(parseHostHeader('')).toBeUndefined();
    expect(parseHostHeader('[::1')).toBeUndefined();
  });
});

describe('origin validation', () => {
  test('allows an absent origin', () => {
    expect(() => validateOrigin(request({}), options)).not.toThrow();
  });

  test('allows the server origin', () => {
    expect(() =>
      validateOrigin(
        request({ headers: { origin: 'http://127.0.0.1:4310' } }),
        options,
      ),
    ).not.toThrow();
  });

  test('rejects a cross-origin request', () => {
    expect(() =>
      validateOrigin(
        request({ headers: { origin: 'http://evil.example' } }),
        options,
      ),
    ).toThrow();
  });

  test('rejects a cross-site fetch', () => {
    expect(() =>
      validateOrigin(
        request({ headers: { 'sec-fetch-site': 'cross-site' } }),
        options,
      ),
    ).toThrow();
  });

  test('allows the Astro dev origin only in dev mode', () => {
    const devRequest = request({
      headers: { origin: 'http://localhost:4321' },
    });
    expect(() => validateOrigin(devRequest, options)).toThrow();
    expect(() =>
      validateOrigin(devRequest, { ...options, dev: true }),
    ).not.toThrow();
  });

  test('rejects a loopback origin without the configured port', () => {
    const portless = request({ headers: { origin: 'http://localhost' } });
    expect(() => validateOrigin(portless, options)).toThrow();
    expect(() =>
      validateOrigin(portless, { ...options, dev: true }),
    ).not.toThrow();
  });
});

describe('request body limits', () => {
  const transform = jsonBodyTransform(
    Type.Object({ kind: Type.String() }),
    'body',
  );

  test('rejects a non-JSON content type', () => {
    const target = request({
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'hello',
    });
    expect(codeOf(() => transform({ request: target, body: {} }))).toBe(
      'UNSUPPORTED_MEDIA_TYPE',
    );
  });

  test('rejects a declared oversized body', () => {
    const target = request({
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'content-length': String(2_000_000),
      },
      body: '{}',
    });
    expect(codeOf(() => transform({ request: target, body: {} }))).toBe(
      'PAYLOAD_TOO_LARGE',
    );
  });

  test('accepts a valid body', () => {
    const target = request({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"kind":"season"}',
    });
    expect(() =>
      transform({ request: target, body: { kind: 'season' } }),
    ).not.toThrow();
  });

  test('rejects a body that does not match the schema', () => {
    const target = request({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"kind":1}',
    });
    expect(
      codeOf(() => transform({ request: target, body: { kind: 1 } })),
    ).toBe('BAD_REQUEST');
  });

  test('maps origin failures to a non-empty error code', () => {
    expect(
      codeOf(() =>
        validateOrigin(
          request({ headers: { origin: 'http://evil.example' } }),
          options,
        ),
      ),
    ).toBe('FORBIDDEN');
  });
});
