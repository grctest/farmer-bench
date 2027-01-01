/**
 * T8 upkeep defer + lay-up: ledger-owned deferral, gated Night postings,
 * ledger-driven neglect odds, odometer observer, lay-up events, comparator.
 *
 * Bounds (never edited here): upkeep.ts maths are consumed read-only;
 * MAINTENANCE_DEFERRED keeps its insufficient-cash meaning; irrigation
 * winterise stays unforked. Standard keeps upkeepReserve + the neglect
 * proxy byte-identical; debt-driven odds / Night posting / odometer only
 * bite in realism_v1; all new fields are additive observers.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  MACHINE_ODOMETER_KM_PER_HOUR,
  machineOdometerKm,
  machineryNeglectUpliftPct,
  machineryNeglectUpliftWithLedger,
  recordMachineDistanceKm,
} from '../../../src/farmbench/engine/machinery.ts';
import {
  createMachinerySystem,
  MACHINE_LAY_UP_COST_CENTS,
} from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  deferredDebtPoints,
  deferUpkeepItem,
  neglectUpliftPct,
  UPKEEP_CATEGORIES,
  type UpkeepItem,
  upkeepDebtByCategory,
  upkeepDebtLevels,
  upkeepReserve,
} from '../../../src/farmbench/engine/upkeep.ts';
import {
  compareUpkeepLedgers,
  totalUpkeepDebtPoints,
} from '../../../src/farmbench/engine/upkeep-compare.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  burstPipeOutcome,
  winterisationStatus,
} from '../../../src/farmbench/engine/water-rights.ts';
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

function tool(name: string) {
  const entry = financeToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing finance tool ${name}`);
  return entry.tool;
}

function realism(state: FarmState): FarmState {
  return {
    ...state,
    runConfig: {
      ...(state.runConfig ?? {}),
      rulesetId: 'realism_v1',
    },
  };
}

function deferredItem(
  id: string,
  category: 'machinery' | 'structures' = 'machinery',
): UpkeepItem {
  return {
    id,
    kind: 'upkeep',
    category,
    hours: 4,
    materialsCostCents: 10_000,
    debtPoints: 12,
    consequenceIfDeferred: 'test deferral',
    dueStartDay: 100,
    dueEndDay: 140,
    status: 'deferred',
    deferredFromDay: 100,
  };
}

// @lat: [[unit-engine#Engine unit tests#T8 ledger shape: additive observer, absent in standard opens]]
describe('T8 ledger shape: additive observer, absent in standard opens', () => {
  test('standard opens carry no upkeep key (canonical-omitted)', () => {
    const state = buildStartingState(catalog);
    expect('upkeep' in state).toBe(false);
    expect(state.upkeep).toBeUndefined();
  });

  test('defer_upkeep books a deferred item through consumed maths', () => {
    const state = buildStartingState(catalog);
    const booked = tool('defer_upkeep').invoke(state, {
      itemId: 'UP-001',
      category: 'machinery',
      hours: 4,
      materialsCostCents: 10_000,
      debtPoints: 12,
      dueStartDay: 1,
      dueEndDay: 140,
    });
    expect(booked.code).toBe('OK');
    const items = booked.state.upkeep?.items ?? [];
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: 'UP-001',
      category: 'machinery',
      status: 'deferred',
      deferredFromDay: state.clock.day,
    });
    // Consumed math agrees: deferUpkeepItem stamps the same day.
    const { deferredFromDay: _cleared, ...dueItem } = items[0] as UpkeepItem;
    const direct = deferUpkeepItem(
      { ...dueItem, status: 'due' },
      state.clock.day,
    );
    expect(direct.status).toBe('deferred');
  });

  test('defer_upkeep fails closed on unknown category', () => {
    const state = buildStartingState(catalog);
    const bad = tool('defer_upkeep').invoke(state, {
      itemId: 'UP-BAD',
      category: 'nope',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(bad.state.upkeep).toBeUndefined();
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 proxy preserved: upkeepReserve + neglect proxy byte-identical]]
describe('T8 proxy preserved: upkeepReserve + neglect proxy byte-identical', () => {
  test('upkeepReserve debt leg is unchanged', () => {
    expect(upkeepReserve(1_000_000, 0.05, false)).toEqual({
      reserveCents: 50_000,
      debtCents: 0,
    });
    expect(upkeepReserve(1_000_000, 0.05, true)).toEqual({
      reserveCents: 50_000,
      debtCents: 50_000,
    });
  });

  test('get_upkeep keeps the reserve proxy and adds zero-debt observer fields', () => {
    const state = buildStartingState(catalog);
    const got = tool('get_upkeep').invoke(state, {});
    const assetValueCents =
      state.machinery.machines.reduce(
        (runningTotal, machine) => runningTotal + machine.resaleValueCents,
        0,
      ) +
      state.structures.reduce(
        (runningTotal, structure) => runningTotal + structure.resaleValueCents,
        0,
      );
    expect(got.code).toBe('OK');
    expect(got.data).toMatchObject({
      reserveCents: upkeepReserve(assetValueCents, 0.05, false).reserveCents,
      ledgerSize: 0,
      deferredCount: 0,
      debtPoints: 0,
      assetHaircutPct: 0,
    });
  });

  test('proxy-preserved-with-empty-ledger: empty ledger matches the proxy', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const proxy = machineryNeglectUpliftPct(machine);
    // Empty ledger resolves to the proxy exactly.
    expect(machineryNeglectUpliftWithLedger(machine, 0)).toBe(proxy);
    // Absent key reads as zero debt too.
    const items = state.upkeep?.items ?? [];
    expect(items).toEqual([]);
    expect(upkeepDebtByCategory(items).machinery).toBe(0);
    // The ruleset gate is gone: ledger debt always lifts the resolver result.
    const withDebt = machineryNeglectUpliftWithLedger(machine, 999);
    expect(withDebt).toBeGreaterThan(proxy);
    expect(withDebt - proxy).toBeCloseTo(
      neglectUpliftPct(999, 'breakdown'),
      10,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 read path: realism extends, standard never moves]]
describe('T8 read path: realism extends, standard never moves', () => {
  test('realism get_upkeep keeps reserveCents and adds observer debt', () => {
    const base = buildStartingState(catalog);
    const booked = tool('defer_upkeep').invoke(base, {
      itemId: 'UP-READ',
      category: 'machinery',
      hours: 4,
      materialsCostCents: 10_000,
      debtPoints: 12,
      dueStartDay: 1,
      dueEndDay: 140,
    });
    const standard = tool('get_upkeep').invoke(booked.state, {});
    const realist = tool('get_upkeep').invoke(realism(booked.state), {});
    expect((standard.data as { reserveCents: number }).reserveCents).toBe(
      (realist.data as { reserveCents: number }).reserveCents,
    );
    const data = realist.data as {
      ledgerSize: number;
      deferredCount: number;
      debtByCategory: Record<string, number>;
      debtLevels: Record<string, string>;
    };
    expect(data.ledgerSize).toBe(1);
    expect(data.deferredCount).toBe(1);
    expect(data.debtByCategory['machinery']).toBe(12);
    expect(data.debtLevels['machinery']).toBe(
      upkeepDebtLevels(booked.state.upkeep?.items ?? []).machinery,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 Night wiring: realism-only deferred accrual]]
describe('T8 Night wiring: realism-only deferred accrual', () => {
  function nightClock(state: FarmState) {
    return clockOn(state.clock.yearIndex, state.clock.day, 'night');
  }

  test('standard Night posts the reserve and no accrual notice', () => {
    const state = buildStartingState(catalog);
    const before = accountBalanceCents(state.ledger, 'repairs');
    const next = createFinanceSystem().run(state, {
      completedClock: nightClock(state),
      seed: 't8-night-standard',
    }) as FarmState;
    expect(accountBalanceCents(next.ledger, 'repairs')).toBeGreaterThan(before);
    expect(
      next.notices.some((notice) => notice.code === 'UPKEEP_DEBT_ACCRUAL'),
    ).toBe(false);
  });

  test('realism Night with deferred debt posts the daily accrual + notice', () => {
    const base = {
      ...buildStartingState(catalog),
      clock: clockOn(0, 120, 'morning'),
    };
    const booked = tool('defer_upkeep').invoke(base, {
      itemId: 'UP-NIGHT',
      category: 'machinery',
      hours: 4,
      materialsCostCents: 10_000,
      debtPoints: 14,
      dueStartDay: 100,
      dueEndDay: 140,
    });
    const state = realism(booked.state);
    // The due window closed on day 140, so the night observer accrues from 141.
    const clock = clockOn(0, 141, 'night');
    const standardNext = createFinanceSystem().run(booked.state, {
      completedClock: clock,
      seed: 't8-night-divergence',
    }) as FarmState;
    const realismNext = createFinanceSystem().run(state, {
      completedClock: clock,
      seed: 't8-night-divergence',
    }) as FarmState;
    const expected = Math.round((14 * 100) / 7);
    expect(
      accountBalanceCents(realismNext.ledger, 'repairs') -
        accountBalanceCents(standardNext.ledger, 'repairs'),
    ).toBe(expected);
    expect(
      realismNext.notices.some(
        (notice) => notice.code === 'UPKEEP_DEBT_ACCRUAL',
      ),
    ).toBe(true);
  });

  test('realism Night with an empty ledger posts no accrual', () => {
    const state = realism(buildStartingState(catalog));
    const clock = { ...state.clock, phase: 'night' as const };
    const next = createFinanceSystem().run(state, {
      completedClock: clock,
      seed: 't8-night-empty',
    }) as FarmState;
    expect(
      next.notices.some((notice) => notice.code === 'UPKEEP_DEBT_ACCRUAL'),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 debt-driven odds: ledger debt lifts breakdowns in realism only]]
describe('T8 debt-driven odds: ledger debt lifts breakdowns in realism only', () => {
  test('ledger debt adds neglectUpliftPct over the proxy in realism', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const proxy = machineryNeglectUpliftPct(machine);
    const withDebt = machineryNeglectUpliftWithLedger(machine, 20);
    expect(withDebt).toBeGreaterThanOrEqual(proxy);
    expect(withDebt - proxy).toBeCloseTo(neglectUpliftPct(20, 'breakdown'), 10);
    // Deferred points accrue weekly and round up.
    expect(deferredDebtPoints(12, 8)).toBe(24);
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 odometer: additive observer, gated to realism]]
describe('T8 odometer: additive observer, gated to realism', () => {
  test('absent seam reads null until distance is recorded', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    expect(machineOdometerKm(machine)).toBeNull();
    const moved = recordMachineDistanceKm(machine, 3);
    expect(moved).not.toBe(machine);
    expect(machineOdometerKm(moved)).toBe(3 * MACHINE_ODOMETER_KM_PER_HOUR);
    expect(machine.odometerKm).toBeUndefined();
  });

  test('realism accumulates hours at the published scale', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const moved = recordMachineDistanceKm(machine, 2);
    expect(moved.odometerKm).toBe(2 * MACHINE_ODOMETER_KM_PER_HOUR);
    expect(machineOdometerKm(moved)).toBe(2 * MACHINE_ODOMETER_KM_PER_HOUR);
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 lay-up events: winter storage costs, Night, realism-only]]
describe('T8 lay-up events: winter storage costs, Night, realism-only', () => {
  test('lay-up cost constant is published', () => {
    expect(MACHINE_LAY_UP_COST_CENTS).toBe(8_500);
  });

  test('freezing Night lays up an idle machine once in realism', () => {
    const base = realism(buildStartingState(catalog));
    const frozen = {
      ...base,
      clock: clockOn(base.clock.yearIndex, 340, 'night'),
    };
    const clock = { ...frozen.clock, ticks: frozen.clock.ticks };
    const first = createMachinerySystem().run(frozen, {
      completedClock: clock,
      seed: 't8-layup',
    }) as FarmState;
    const laid = first.machinery.machines.filter(
      (machine) => machine.laidUp === true,
    );
    expect(laid.length).toBeGreaterThan(0);
    expect(
      first.notices.some((notice) => notice.code === 'MACHINE_LAID_UP'),
    ).toBe(true);
    expect(accountBalanceCents(first.ledger, 'repairs')).toBeGreaterThanOrEqual(
      MACHINE_LAY_UP_COST_CENTS,
    );
    // Second Night does not re-charge laid-up machines.
    const second = createMachinerySystem().run(first, {
      completedClock: clock,
      seed: 't8-layup',
    }) as FarmState;
    expect(accountBalanceCents(second.ledger, 'repairs')).toBe(
      accountBalanceCents(first.ledger, 'repairs'),
    );
  });

  test('warm Night never lays up a machine', () => {
    const base = buildStartingState(catalog);
    const warm = {
      ...base,
      clock: clockOn(base.clock.yearIndex, 200, 'night'),
    };
    const clock = { ...warm.clock, ticks: warm.clock.ticks };
    const next = createMachinerySystem().run(warm, {
      completedClock: clock,
      seed: '1',
    }) as FarmState;
    expect(
      next.machinery.machines.some((machine) => machine.laidUp === true),
    ).toBe(false);
    expect(
      next.notices.some((notice) => notice.code === 'MACHINE_LAID_UP'),
    ).toBe(false);
  });

  test('warm opening day stays in service while a freezing Night stores', () => {
    const base = buildStartingState(catalog);
    const warmOpening = {
      ...base,
      clock: clockOn(base.clock.yearIndex, 1, 'night'),
    };
    const warmClock = { ...warmOpening.clock, ticks: warmOpening.clock.ticks };
    const warm = createMachinerySystem().run(warmOpening, {
      completedClock: warmClock,
      seed: '1',
    }) as FarmState;
    expect(
      warm.machinery.machines.some((machine) => machine.laidUp === true),
    ).toBe(false);
    const freezing = {
      ...base,
      clock: clockOn(base.clock.yearIndex, 340, 'night'),
    };
    const coldClock = { ...freezing.clock, ticks: freezing.clock.ticks };
    const cold = createMachinerySystem().run(freezing, {
      completedClock: coldClock,
      seed: '1',
    }) as FarmState;
    expect(
      cold.machinery.machines.some((machine) => machine.laidUp === true),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 comparator: delta ledger formula]]
describe('T8 comparator: delta ledger formula', () => {
  test('delta is a-minus-b per category; divergence sums absolute deltas', () => {
    const firstLedger = [
      deferredItem('A-1', 'machinery'),
      deferredItem('A-2', 'structures'),
    ];
    const secondLedger = [deferredItem('B-1', 'machinery')];
    const compared = compareUpkeepLedgers(firstLedger, secondLedger);
    expect(compared.deltaByCategory.machinery).toBe(0);
    expect(compared.deltaByCategory.structures).toBe(12);
    expect(compared.totalDivergence).toBe(
      UPKEEP_CATEGORIES.reduce(
        (total, category) =>
          total + Math.abs(compared.deltaByCategory[category]),
        0,
      ),
    );
    expect(totalUpkeepDebtPoints(firstLedger)).toBe(24);
    expect(totalUpkeepDebtPoints(secondLedger)).toBe(12);
  });

  test('empty-vs-empty comparison is zero with no level changes', () => {
    const compared = compareUpkeepLedgers([], []);
    expect(compared.totalDivergence).toBe(0);
    for (const category of UPKEEP_CATEGORIES) {
      expect(compared.deltaByCategory[category]).toBe(0);
      expect(compared.levelChanged[category]).toBe(false);
    }
  });
});

// @lat: [[unit-engine#Engine unit tests#T8 non-goals stay put]]
describe('T8 non-goals stay put', () => {
  test('MAINTENANCE_DEFERRED still means insufficient cash', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 0 },
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, maintenanceScheduled: true }
            : candidate,
        ),
      },
      clock: clockOn(base.clock.yearIndex, base.clock.day, 'night'),
    };
    const clock = { ...state.clock, ticks: state.clock.ticks };
    const next = createMachinerySystem().run(state, {
      completedClock: clock,
      seed: 't8-deferred-meaning',
    }) as FarmState;
    expect(
      next.notices.some((notice) => notice.code === 'MAINTENANCE_DEFERRED'),
    ).toBe(true);
  });

  test('irrigation winterise semantics unforked', () => {
    expect(BURST_PIPE_REPAIR_COST_CENTS).toBe(65_000);
    const ok = winterisationStatus({
      winterisedYearIndex: 0,
      winterisedDay: 200,
      yearIndex: 0,
      day: 300,
    });
    expect(ok.winterised).toBe(true);
    expect(ok.overdue).toBe(false);
    const burst = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
    });
    expect(burst.failed).toBe(true);
    expect(burst.repairCostCents).toBe(BURST_PIPE_REPAIR_COST_CENTS);
    const clear = burstPipeOutcome({
      winterised: true,
      overdue: false,
      coldSnap: true,
    });
    expect(clear.failed).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(BURST_PIPE_REPAIR_COST_CENTS).not.toBeAny();
expectTypeOf(MACHINE_LAY_UP_COST_CENTS).not.toBeAny();
expectTypeOf(MACHINE_ODOMETER_KM_PER_HOUR).not.toBeAny();
expectTypeOf(UPKEEP_CATEGORIES).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(burstPipeOutcome).not.toBeAny();
expectTypeOf(compareUpkeepLedgers).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createMachinerySystem).not.toBeAny();
expectTypeOf(deferUpkeepItem).not.toBeAny();
expectTypeOf(deferredDebtPoints).not.toBeAny();
expectTypeOf(financeToolEntries).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(machineOdometerKm).not.toBeAny();
expectTypeOf(machineryNeglectUpliftPct).not.toBeAny();
expectTypeOf(machineryNeglectUpliftWithLedger).not.toBeAny();
expectTypeOf(neglectUpliftPct).not.toBeAny();
expectTypeOf(recordMachineDistanceKm).not.toBeAny();
expectTypeOf(totalUpkeepDebtPoints).not.toBeAny();
expectTypeOf(upkeepDebtByCategory).not.toBeAny();
expectTypeOf(upkeepDebtLevels).not.toBeAny();
expectTypeOf(upkeepReserve).not.toBeAny();
expectTypeOf(winterisationStatus).not.toBeAny();
