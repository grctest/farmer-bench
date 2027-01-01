/** Observation cache identity and option isolation. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { CanonicalCacheMutationError } from '../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  cachedObservation,
} from '../../../src/farmbench/engine/observe.ts';

// @lat: [[unit-engine#Engine unit tests#observe-cache]]
describe('cached observation', () => {
  test('reuses one view per state/options and isolates option changes', async () => {
    const run = await createRun({ seed: 'observe-cache' });
    const first = cachedObservation(run.state);
    const second = cachedObservation(run.state);
    expect(second).toBe(first);
    expect(first).toEqual(buildObservation(run.state));

    const noYesterday = cachedObservation(run.state, {
      includeYesterday: false,
    });
    expect(noYesterday).not.toBe(first);
    expect(cachedObservation(run.state, { includeYesterday: false })).toBe(
      noYesterday,
    );

    const navPinned = cachedObservation(run.state, { navCents: 42 });
    expect(navPinned.finance.navCents).toBe(42);
    expect(navPinned).not.toBe(first);
  });

  test('observation and weather forecast wrap at the crop-year boundary (F53-1)', async () => {
    const run = await createRun({ seed: '1' });
    for (const day of [360, 361, 365]) {
      const state = {
        ...run.state,
        clock: { ...run.state.clock, day, ticks: (day - 1) * 4 + 1 },
      };
      expect(() => buildObservation(state)).not.toThrow();
    }
  });

  test('positive: a replaced state object yields a fresh view', async () => {
    const run = await createRun({ seed: 'observe-cache-replace' });
    const first = cachedObservation(run.state);
    const replaced = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 555 },
    };
    const fresh = cachedObservation(replaced);
    expect(fresh).not.toBe(first);
    expect(fresh.finance.cashCents).toBe(555);
  });

  test('negative: in-place mutation with verification enabled throws', async () => {
    const run = await createRun({ seed: 'observe-cache-mutation' });
    const first = cachedObservation(run.state);
    const expectedCash = first.finance.cashCents;
    const previous = process.env['FARMBENCH_VERIFY_CACHE'];
    process.env['FARMBENCH_VERIFY_CACHE'] = '1';
    try {
      (run.state.finance as { cashCents: number }).cashCents = expectedCash + 1;
      expect(() => cachedObservation(run.state)).toThrow(
        CanonicalCacheMutationError,
      );
    } finally {
      if (previous === undefined) {
        delete process.env['FARMBENCH_VERIFY_CACHE'];
      } else {
        process.env['FARMBENCH_VERIFY_CACHE'] = previous;
      }
    }
  });
  test('negative: a deep in-place mutation under verification throws without scalar drift', async () => {
    const run = await createRun({ seed: 'observe-cache-deep-mutation' });
    const first = cachedObservation(run.state);
    const expectedTick = first.tick;
    const expectedCash = first.finance.cashCents;
    const expectedNav = first.finance.navCents;
    const previous = process.env['FARMBENCH_VERIFY_CACHE'];
    process.env['FARMBENCH_VERIFY_CACHE'] = '1';
    try {
      (
        run.state.fields[0]?.soil as { nitrateNitrogenKgHa: number }
      ).nitrateNitrogenKgHa += 1;
      expect(first.tick).toBe(expectedTick);
      expect(first.finance.cashCents).toBe(expectedCash);
      expect(first.finance.navCents).toBe(expectedNav);
      expect(() => cachedObservation(run.state)).toThrow(
        CanonicalCacheMutationError,
      );
    } finally {
      if (previous === undefined) {
        delete process.env['FARMBENCH_VERIFY_CACHE'];
      } else {
        process.env['FARMBENCH_VERIFY_CACHE'] = previous;
      }
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(cachedObservation).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
