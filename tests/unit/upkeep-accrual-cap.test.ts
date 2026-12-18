/** Deferred-upkeep accrual keeps its annual cap as a non-shrinking high-water mark. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  applyUpkeepDeferredAccrual,
  upkeepDeferredAccrualAnnualCapCents,
  upkeepDeferredAccrualCapKey,
  upkeepDeferredAccrualTotalKey,
} from '../../src/farmbench/engine/finance-upkeep.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import type { UpkeepItem } from '../../src/farmbench/engine/upkeep.ts';

const catalog = await loadCatalogBundle();

function atYearDay(
  state: FarmState,
  yearIndex: number,
  day: number,
): FarmState {
  const clock = {
    ...state.clock,
    yearIndex,
    day,
    phase: 'night' as const,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return { ...state, clock };
}

function upkeepState(
  state: FarmState,
  debtPoints: number,
  cumulativeCents: number,
  storedCapCents?: number,
): FarmState {
  const item: UpkeepItem = {
    id: 'UP-CAP',
    kind: 'service',
    category: 'machinery',
    hours: 1,
    materialsCostCents: 0,
    debtPoints,
    consequenceIfDeferred: 'breakdown',
    dueStartDay: 1,
    dueEndDay: 365,
    status: 'deferred',
    deferredFromDay: 1,
  };
  const yearIndex = state.clock.yearIndex;
  return {
    ...state,
    upkeep: { items: [item] },
    programsState: {
      applications: [],
      funds: {
        [upkeepDeferredAccrualTotalKey(yearIndex)]: cumulativeCents,
        ...(storedCapCents === undefined
          ? {}
          : { [upkeepDeferredAccrualCapKey(yearIndex)]: storedCapCents }),
      },
    },
  };
}

// @lat: [[unit#Unit test suite#upkeep-accrual-cap]]
describe('deferred-upkeep annual cap', () => {
  test('the stored cap keeps accruing after the debt load falls', () => {
    const capAtForty = upkeepDeferredAccrualAnnualCapCents(40);
    const base = atYearDay(
      upkeepState(buildStartingState(catalog), 40, capAtForty - 1000),
      0,
      10,
    );
    const first = applyUpkeepDeferredAccrual(base, base.clock);
    expect(first.programsState?.funds[upkeepDeferredAccrualCapKey(0)]).toBe(
      capAtForty,
    );
    const firstTotal =
      first.programsState?.funds[upkeepDeferredAccrualTotalKey(0)] ?? 0;
    expect(firstTotal).toBeGreaterThan(capAtForty - 1000);

    const lowered = atYearDay(
      upkeepState(first, 10, firstTotal, capAtForty),
      0,
      11,
    );
    const repairsBefore = accountBalanceCents(lowered.ledger, 'repairs');
    const second = applyUpkeepDeferredAccrual(lowered, lowered.clock);
    const secondTotal =
      second.programsState?.funds[upkeepDeferredAccrualTotalKey(0)] ?? 0;
    expect(secondTotal).toBeGreaterThan(firstTotal);
    expect(accountBalanceCents(second.ledger, 'repairs')).toBeGreaterThan(
      repairsBefore,
    );
  });

  test('a constant debt load stops exactly at the annual cap', () => {
    const cap = upkeepDeferredAccrualAnnualCapCents(40);
    const base = atYearDay(
      upkeepState(buildStartingState(catalog), 40, cap - 100),
      0,
      10,
    );
    const first = applyUpkeepDeferredAccrual(base, base.clock);
    expect(first.programsState?.funds[upkeepDeferredAccrualTotalKey(0)]).toBe(
      cap,
    );

    const next = atYearDay(first, 0, 11);
    const repairsBefore = accountBalanceCents(next.ledger, 'repairs');
    const second = applyUpkeepDeferredAccrual(next, next.clock);
    expect(second.programsState?.funds[upkeepDeferredAccrualTotalKey(0)]).toBe(
      cap,
    );
    expect(accountBalanceCents(second.ledger, 'repairs')).toBe(repairsBefore);
  });
});
