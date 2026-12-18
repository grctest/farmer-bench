/** Upkeep reserve. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  postUpkeepTimeWeightedAccrual,
  upkeepReserve,
  upkeepTimeWeightedDebtPoints,
} from '../../../src/farmbench/engine/upkeep.ts';

const catalog = await loadCatalogBundle();

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

// @lat: [[unit-engine#Engine unit tests#upkeep reserve]]
describe('upkeep reserve', () => {
  test('calculates reserve and deferred debt', () => {
    expect(upkeepReserve(1_000, 0.05, false)).toEqual({
      reserveCents: 50,
      debtCents: 0,
    });
    expect(upkeepReserve(1_000, 0.05, true)).toEqual({
      reserveCents: 50,
      debtCents: 50,
    });
  });

  test('rejects invalid asset values and reserve rates', () => {
    expect(() => upkeepReserve(-1, 0.05, false)).toThrow(
      'asset value must be a non-negative safe integer',
    );
    expect(() => upkeepReserve(1.5, 0.05, false)).toThrow(
      'asset value must be a non-negative safe integer',
    );
    expect(() => upkeepReserve(1_000, Number.NaN, false)).toThrow(
      'upkeep rate must be between 0 and 1',
    );
    expect(() => upkeepReserve(1_000, 1.01, false)).toThrow(
      'upkeep rate must be between 0 and 1',
    );
  });

  test('time-weighted debt accrues weekly per deferred item', () => {
    const item = {
      id: 'UP-1',
      kind: 'grease',
      category: 'machinery' as const,
      hours: 2,
      materialsCostCents: 100,
      debtPoints: 5,
      consequenceIfDeferred: 'rust',
      dueStartDay: 1,
      dueEndDay: 30,
      status: 'deferred' as const,
      deferredFromDay: 1,
    };
    expect(upkeepTimeWeightedDebtPoints([item], 1)).toBe(0);
    expect(upkeepTimeWeightedDebtPoints([item], 8)).toBe(5);
    expect(upkeepTimeWeightedDebtPoints([item], 15)).toBe(10);
    expect(
      upkeepTimeWeightedDebtPoints([{ ...item, status: 'done' as const }], 30),
    ).toBe(0);
  });

  test('the time-weighted top-up posts only the incremental leg', () => {
    const base = buildStartingState(catalog);
    const item = {
      id: 'UP-TW',
      kind: 'grease',
      category: 'machinery' as const,
      hours: 2,
      materialsCostCents: 100,
      debtPoints: 5,
      consequenceIfDeferred: 'rust',
      dueStartDay: 1,
      dueEndDay: 30,
      status: 'deferred' as const,
      deferredFromDay: 1,
    };
    // Deferred yesterday: nothing incremental, state untouched.
    const fresh = {
      ...base,
      upkeep: { items: [{ ...item, deferredFromDay: 15 }] },
      clock: clockOn(base.clock.yearIndex, 15, base.clock.phase),
    };
    expect(postUpkeepTimeWeightedAccrual(fresh, fresh.clock)).toBe(fresh);
    // Deferred two weeks back: 10 time-weighted points on a 5-point base,
    // so the incremental 5 points accrue 500c/week prorated daily.
    const aged = {
      ...base,
      upkeep: { items: [item] },
      clock: clockOn(base.clock.yearIndex, 15, base.clock.phase),
    };
    const cashBefore = aged.finance.cashCents;
    const posted = postUpkeepTimeWeightedAccrual(aged, aged.clock);
    expect(posted).not.toBe(aged);
    expect(cashBefore - posted.finance.cashCents).toBe(
      Math.round(((10 - 5) * 100) / 7),
    );
    expect(
      posted.notices.some((notice) => notice.code === 'UPKEEP_DEBT_ACCRUAL'),
    ).toBe(true);
    // No upkeep ledger: strict no-op.
    expect(postUpkeepTimeWeightedAccrual(base, base.clock)).toBe(base);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(postUpkeepTimeWeightedAccrual).not.toBeAny();
expectTypeOf(upkeepReserve).not.toBeAny();
expectTypeOf(upkeepTimeWeightedDebtPoints).not.toBeAny();
