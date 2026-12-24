/** Observation cache identity and option isolation. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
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
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(cachedObservation).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
