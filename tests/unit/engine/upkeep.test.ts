/** Upkeep reserve. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { applyUpkeepDeferredAccrual } from '../../../src/farmbench/engine/finance-upkeep.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  postUpkeepTimeWeightedAccrual,
  upkeepReserve,
  upkeepTimeWeightedDebtPoints,
} from '../../../src/farmbench/engine/upkeep.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';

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
      dueEndDay: 2,
      status: 'deferred' as const,
      deferredFromDay: 1,
    };
    // Still inside the due window: the clock has not started.
    expect(upkeepTimeWeightedDebtPoints([item], 1)).toBe(0);
    expect(upkeepTimeWeightedDebtPoints([item], 2)).toBe(0);
    // Window closed on day 3; weekly accrual starts.
    expect(upkeepTimeWeightedDebtPoints([item], 3)).toBe(5);
    expect(upkeepTimeWeightedDebtPoints([item], 8)).toBe(5);
    expect(upkeepTimeWeightedDebtPoints([item], 15)).toBe(10);
    expect(
      upkeepTimeWeightedDebtPoints([{ ...item, status: 'done' as const }], 30),
    ).toBe(0);
  });

  test('time-weighted debt carries deferral days across the crop-year boundary', () => {
    const item = {
      id: 'UP-XY',
      kind: 'grease',
      category: 'machinery' as const,
      hours: 2,
      materialsCostCents: 100,
      debtPoints: 3,
      consequenceIfDeferred: 'rust',
      dueStartDay: 340,
      dueEndDay: 360,
      status: 'deferred' as const,
      deferredFromDay: 355,
      deferredFromYearIndex: 0,
    };
    // Same-year deferral inside the due window accrues nothing.
    expect(upkeepTimeWeightedDebtPoints([item], 360, 0)).toBe(0);
    // Deferred year 0 day 355, evaluated year 1 day 5: 15 elapsed days, window
    // closed.
    expect(upkeepTimeWeightedDebtPoints([item], 5, 1)).toBe(9);
    // A legacy row without a year index never escalates across the boundary.
    const legacy = {
      ...item,
      deferredFromYearIndex: undefined,
    };
    expect(upkeepTimeWeightedDebtPoints([legacy], 5, 1)).toBe(0);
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
      dueEndDay: 10,
      status: 'deferred' as const,
      deferredFromDay: 1,
    };
    // Deferred today: nothing incremental, state untouched.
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

  test('defer_upkeep refuses work outside its due window', () => {
    const tool = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'defer_upkeep',
    )?.tool;
    if (tool === undefined) throw new Error('missing defer_upkeep');
    const state = buildStartingState(catalog);
    const outOfWindow = tool.invoke(state, {
      itemId: 'UP-EARLY',
      category: 'machinery',
      hours: 2,
      materialsCostCents: 0,
      debtPoints: 5,
      dueStartDay: 200,
      dueEndDay: 220,
    });
    expect(outOfWindow.code).toBe('DUE_WINDOW_CLOSED');
    expect(outOfWindow.state.upkeep).toBeUndefined();

    const inWindow = tool.invoke(state, {
      itemId: 'UP-OPEN',
      category: 'machinery',
      hours: 2,
      materialsCostCents: 0,
      debtPoints: 5,
      dueStartDay: 1,
      dueEndDay: 30,
    });
    expect(inWindow.code).toBe('OK');
    expect(inWindow.state.upkeep?.items[0]?.status).toBe('deferred');
  });

  test('deferred upkeep accrues nothing while its due window is open', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      upkeep: {
        items: [
          {
            id: 'UP-WINDOW',
            kind: 'grease',
            category: 'machinery' as const,
            hours: 2,
            materialsCostCents: 0,
            debtPoints: 7,
            consequenceIfDeferred: 'rust',
            dueStartDay: 1,
            dueEndDay: 30,
            status: 'deferred' as const,
            deferredFromDay: 1,
            deferredFromYearIndex: 0,
          },
        ],
      },
    };
    const insideWindow = clockOn(0, 15, 'night');
    expect(applyUpkeepDeferredAccrual(state, insideWindow)).toBe(state);
    const closedWindow = clockOn(0, 31, 'night');
    const accrual = applyUpkeepDeferredAccrual(state, closedWindow);
    expect(accrual).not.toBe(state);
    expect(
      accrual.notices.some((notice) => notice.code === 'UPKEEP_DEBT_ACCRUAL'),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(postUpkeepTimeWeightedAccrual).not.toBeAny();
expectTypeOf(upkeepReserve).not.toBeAny();
expectTypeOf(upkeepTimeWeightedDebtPoints).not.toBeAny();
