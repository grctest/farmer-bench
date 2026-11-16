/** Initial golden vectors. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  canonicalHash,
  canonicalStringify,
} from '../../src/farmbench/core/canonical.ts';
import { poisson, uniform } from '../../src/farmbench/core/rng.ts';

// @lat: [[golden#Golden test suite#initial golden vectors]]
describe('initial golden vectors', () => {
  test('canonical JSON has a stable encoding', () => {
    expect(canonicalStringify({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
  });

  test('counter RNG has a stable vector', () => {
    expect(uniform('golden-seed', 'weather', 1, 'morning', 0)).toBe(
      0.4459064328054225,
    );
  });

  test('canonical state hashes include the versioned domain separator', () => {
    expect(canonicalHash({ a: 1, b: 2 })).toBe(
      '96803c70764c58d432ed9a2d6b436a7e12608047a1e6fe35d5d19bc0a3f7b4fc',
    );
  });

  test('integer RNG distributions retain a stable vector', () => {
    expect(poisson(3, 'golden-seed', 'weather', 1, 'morning', 0)).toBe(4);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(canonicalHash).not.toBeAny();
expectTypeOf(canonicalStringify).not.toBeAny();
expectTypeOf(poisson).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
