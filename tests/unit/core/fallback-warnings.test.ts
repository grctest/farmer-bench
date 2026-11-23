/** Fallback warning scoping across synchronous and async boundaries. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { FallbackWarning } from '../../../src/farmbench/core/fallback-warnings.ts';
import {
  recordFallbackWarning,
  withFallbackWarnings,
} from '../../../src/farmbench/core/fallback-warnings.ts';

// @lat: [[unit-core#Core unit tests#fallback warning scopes]]
describe('fallback warning scopes', () => {
  test('is a no-op outside a scope', () => {
    expect(() =>
      recordFallbackWarning({ code: 'OUTSIDE', source: 'test', message: 'm' }),
    ).not.toThrow();
  });

  test('isolates nested scopes', () => {
    const outer: FallbackWarning[] = [];
    const inner: FallbackWarning[] = [];
    withFallbackWarnings(outer, () => {
      recordFallbackWarning({ code: 'w1', source: 'test', message: 'm' });
      withFallbackWarnings(inner, () => {
        recordFallbackWarning({ code: 'w2', source: 'test', message: 'm' });
      });
      recordFallbackWarning({ code: 'w3', source: 'test', message: 'm' });
    });
    expect(outer.map((entry) => entry.code)).toEqual(['w1', 'w3']);
    expect(inner.map((entry) => entry.code)).toEqual(['w2']);
  });

  test('propagates across await boundaries', async () => {
    const warnings: FallbackWarning[] = [];
    await withFallbackWarnings(warnings, async () => {
      await Promise.resolve();
      recordFallbackWarning({ code: 'ASYNC', source: 'test', message: 'm' });
    });
    expect(warnings.map((entry) => entry.code)).toEqual(['ASYNC']);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(recordFallbackWarning).returns.toBeVoid();
expectTypeOf(withFallbackWarnings).not.toBeAny();
