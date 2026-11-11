/** CanonicalStringify. */
import { describe, expect, test } from 'bun:test';
import {
  canonicalHash,
  canonicalStringify,
} from '../../../src/farmbench/core/canonical.ts';

describe('canonicalStringify', () => {
  test('sorts object keys and normalizes negative zero', () => {
    expect(canonicalStringify({ z: -0, b: 2, a: 1 })).toBe(
      '{"a":1,"b":2,"z":0}',
    );
  });

  test('hashes equivalent values with an explicit stable canonical version', () => {
    expect(canonicalHash({ b: 2, a: 1 })).toBe(canonicalHash({ a: 1, b: 2 }));
    expect(canonicalHash({ value: 1 })).toMatch(/^[a-f0-9]{64}$/);
  });

  test('sorts Map entries and Set values', () => {
    const map = new Map<string, unknown>([
      ['z', 1],
      ['a', 2],
    ]);
    const set = new Set(['z', 'a']);
    expect(canonicalStringify(map)).toBe(
      '{"$farmbenchType":"Map","entries":[["a",2],["z",1]]}',
    );
    expect(canonicalStringify(set)).toBe(
      '{"$farmbenchType":"Set","values":["a","z"]}',
    );
  });

  test('rejects values JSON would silently lose or rewrite', () => {
    expect(() => canonicalStringify(Number.NaN)).toThrow(TypeError);
    expect(() => canonicalStringify(Number.MAX_SAFE_INTEGER + 2)).toThrow(
      TypeError,
    );
    expect(() => canonicalStringify({ value: undefined })).toThrow(TypeError);
    expect(() => canonicalStringify(1n)).toThrow(TypeError);
  });

  test('rejects cycles and reserved object keys', () => {
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    expect(() => canonicalStringify(cycle)).toThrow(TypeError);
    expect(() => canonicalStringify({ $farmbenchType: 'Map' })).toThrow(
      TypeError,
    );
  });
});
