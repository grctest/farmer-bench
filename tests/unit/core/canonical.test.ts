/** CanonicalStringify. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  CanonicalCacheMutationError,
  canonicalHash,
  canonicalHashCached,
  canonicalStringify,
  sha256HexUtf8,
} from '../../../src/farmbench/core/canonical.ts';

const canonicalElement = fc.oneof(
  fc.string(),
  fc.integer(),
  fc.boolean(),
  fc.constant(null),
);
const canonicalArray = fc.array(
  fc.oneof(canonicalElement, fc.array(canonicalElement, { maxLength: 3 })),
  { maxLength: 4 },
);

// @lat: [[unit-core#Core unit tests#canonicalStringify]]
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
    cycle['self'] = cycle;
    expect(() => canonicalStringify(cycle)).toThrow(TypeError);
    expect(() => canonicalStringify({ $farmbenchType: 'Map' })).toThrow(
      TypeError,
    );
  });

  test('sha256 matches published test vectors (single-vendor hashing)', () => {
    // NIST/SHA-256 known answers: the noble implementation must agree with
    // the retired Bun.CryptoHasher digests bit-for-bit.
    expect(sha256HexUtf8('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(sha256HexUtf8('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(sha256HexUtf8('farmbench')).toHaveLength(64);
  });

  test('round-trips dense arrays through valid JSON', () => {
    fc.assert(
      fc.property(canonicalArray, (items) => {
        expect(JSON.parse(canonicalStringify(items))).toEqual(items);
      }),
    );
  });

  test('keeps distinct arrays distinct', () => {
    fc.assert(
      fc.property(canonicalArray, canonicalArray, (left, right) => {
        if (canonicalStringify(left) === canonicalStringify(right)) {
          expect(left).toEqual(right);
        }
      }),
    );
  });

  test('rejects sparse arrays instead of collapsing holes', () => {
    fc.assert(
      fc.property(
        fc.array(canonicalElement, { minLength: 1, maxLength: 4 }),
        fc.nat(),
        (items, offset) => {
          const sparse = [...items];
          delete sparse[offset % sparse.length];
          expect(() => canonicalStringify(sparse)).toThrow(TypeError);
        },
      ),
    );
    const hole: unknown[] = [];
    hole.length = 1;
    expect(() => canonicalStringify(hole)).toThrow(TypeError);
  });

  test('rejects array element accessors without invoking them', () => {
    let calls = 0;
    const withAccessor = Object.defineProperty([], '0', {
      get: () => {
        calls += 1;
        return 'value';
      },
      enumerable: true,
      configurable: true,
    });
    expect(() => canonicalStringify(withAccessor)).toThrow(TypeError);
    expect(calls).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(canonicalHash).not.toBeAny();
expectTypeOf(canonicalStringify).not.toBeAny();
expectTypeOf(sha256HexUtf8).not.toBeAny();
expectTypeOf(canonicalHashCached).not.toBeAny();

describe('canonicalHashCached mutation contract', () => {
  const withVerify = <T>(run: () => T): T => {
    const previous = process.env['FARMBENCH_VERIFY_CACHE'];
    process.env['FARMBENCH_VERIFY_CACHE'] = '1';
    try {
      return run();
    } finally {
      if (previous === undefined) {
        delete process.env['FARMBENCH_VERIFY_CACHE'];
      } else {
        process.env['FARMBENCH_VERIFY_CACHE'] = previous;
      }
    }
  };

  test('unchanged immutable read returns the same digest', () => {
    const value = { a: 1, inner: { b: 2 } };
    expect(canonicalHashCached(value)).toBe(canonicalHash(value));
    expect(canonicalHashCached(value)).toBe(canonicalHashCached(value));
  });
  test('negative: in-place edit with verification enabled throws', () => {
    const value: { a: number; inner: { b: number } } = {
      a: 1,
      inner: { b: 2 },
    };
    expect(canonicalHashCached(value)).toBe(canonicalHash(value));
    withVerify(() => {
      value.inner.b = 3;
      expect(() => canonicalHashCached(value)).toThrow(
        CanonicalCacheMutationError,
      );
    });
  });

  test('default configuration documents the stale cached digest', () => {
    const previous = process.env['FARMBENCH_VERIFY_CACHE'];
    delete process.env['FARMBENCH_VERIFY_CACHE'];
    try {
      const value: { a: number; inner: { b: number } } = {
        a: 1,
        inner: { b: 2 },
      };
      const before = canonicalHashCached(value);
      value.inner.b = 3;
      expect(canonicalHashCached(value)).toBe(before);
      expect(canonicalHash(value)).not.toBe(before);
    } finally {
      if (previous !== undefined) {
        process.env['FARMBENCH_VERIFY_CACHE'] = previous;
      }
    }
  });
});
