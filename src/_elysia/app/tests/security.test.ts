import { describe, expect, test } from 'bun:test';
import { ApiError } from '../src/errors.ts';
import { parseHostHeader, validateOrigin } from '../src/plugins/security.ts';
import { readJsonBody } from '../src/request.ts';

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
});

describe('request body limits', () => {
  test('rejects a non-JSON content type', async () => {
    const target = request({
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'hello',
    });
    await expect(readJsonBody(target)).rejects.toMatchObject({
      code: 'UNSUPPORTED_MEDIA_TYPE',
    });
  });

  test('rejects a declared oversized body', async () => {
    const target = request({
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'content-length': String(2_000_000),
      },
      body: '{}',
    });
    await expect(readJsonBody(target)).rejects.toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
    });
  });

  test('parses valid JSON', async () => {
    const target = request({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"kind":"season"}',
    });
    await expect(readJsonBody(target)).resolves.toEqual({ kind: 'season' });
  });

  test('rejects malformed JSON', async () => {
    const target = request({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });
    await expect(readJsonBody(target)).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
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
