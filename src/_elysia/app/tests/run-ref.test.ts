import { describe, expect, test } from 'bun:test';
import { assertContained, decodeRunRef, encodeRunRef } from '../src/run-ref.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#run-ref]]
const identity = { provider: 'human', modelKey: 'alex', runId: 'human-1' };

describe('run references', () => {
  test('round-trips a valid identity', () => {
    expect(decodeRunRef(encodeRunRef(identity))).toEqual(identity);
  });

  test('rejects a path separator in a segment', () => {
    expect(() => encodeRunRef({ ...identity, runId: '../secret' })).toThrow();
  });

  test('rejects a null byte in a segment', () => {
    expect(() =>
      encodeRunRef({ ...identity, modelKey: 'alex\u0000' }),
    ).toThrow();
  });

  test('rejects an overlong segment', () => {
    expect(() =>
      encodeRunRef({ ...identity, runId: 'x'.repeat(129) }),
    ).toThrow();
  });

  test('rejects a reference with extra keys', () => {
    const encoded = Buffer.from(
      JSON.stringify({ ...identity, path: '/etc/passwd' }),
    ).toString('base64url');
    expect(() => decodeRunRef(encoded)).toThrow();
  });

  test('rejects non-JSON payloads', () => {
    expect(() =>
      decodeRunRef(Buffer.from('not json').toString('base64url')),
    ).toThrow();
  });

  test('rejects an oversized reference', () => {
    expect(() => decodeRunRef('a'.repeat(1025))).toThrow();
  });
});

describe('containment', () => {
  test('accepts a child path', () => {
    expect(() => assertContained('/data', '/data/runs/x')).not.toThrow();
  });

  test('rejects a parent path', () => {
    expect(() => assertContained('/data', '/data/../secret')).toThrow();
  });

  test('rejects the root itself', () => {
    expect(() => assertContained('/data', '/data')).toThrow();
  });

  test('rejects an absolute escape', () => {
    expect(() => assertContained('/data', '/etc/passwd')).toThrow();
  });
});
