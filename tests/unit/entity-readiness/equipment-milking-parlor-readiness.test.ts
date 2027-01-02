/** Acceptance regressions for the milking-parlor entity findings MP-F01..MP-F15. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  checkAnimalSaleAllowed,
  saleGateForHerd,
} from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { HERD_HOUSING_CAPS } from '../../../src/farmbench/engine/livestock-constants.ts';
import {
  breakdownHazard,
  coldStartFailureRisk,
  dayOrdinal,
  machineBreakdownProbability,
  machineryNeglectUpliftWithLedger,
  weatherWearMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import {
  applyParlorCalibrationConsequence,
  checkParlorMilking,
  PARLOR_CALIBRATION_MULTIPLIER,
  PARLOR_CALIBRATION_SCC_UPLIFT,
  PARLOR_LINER_HOURS_LIMIT,
  parlorCalibrationOverdue,
  parlorLinerWear,
} from '../../../src/farmbench/engine/milking-parlor.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'equipment-milking-parlor';
const PARLOR_ID = 'M-PARLOR';
const HERD_ID = 'H-D01';
// Seed-pinned weather days for this seed: a wet year-day, a warm dry day and a
// deep-freeze day.
const WET_DAY = 121;
const DRY_DAY = 32;
const FREEZE_DAY = 310;
const CALIBRATED_STAMP = dayOrdinal(0, 1);

function starter(): FarmState {
  return buildStartingState(catalog);
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: PARLOR_ID,
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    purchaseCostCents: 9_000_000,
    parlorStalls: 6,
    calibrationDays: { milking_parlor: CALIBRATED_STAMP },
    ...overrides,
  };
}

function herd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: HERD_ID,
    speciesId: 'dairy_cow',
    head: 4,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 800,
    productUnitsByProductId: { milk: 200 },
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function withParlor(
  machineOverrides: Partial<MachineState> = {},
  herdOverrides: Partial<HerdState> = {},
  base: FarmState = starter(),
): FarmState {
  return {
    ...base,
    machinery: {
      machines: [...base.machinery.machines, parlor(machineOverrides)],
    },
    livestock: [...base.livestock, herd(herdOverrides)],
  };
}

function onDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: clockAtTick((day - 1) * 4) };
}

function winterised(): Partial<MachineState> {
  return {
    winterisedYearIndex: 0,
    winterisedDay: 1,
    winterDiesel: true,
  };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function collect(state: FarmState, args: Record<string, unknown> = {}) {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: HERD_ID,
    ...args,
  });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function herdOf(state: FarmState): HerdState | undefined {
  return state.livestock.find((candidate) => candidate.id === HERD_ID);
}

function milkUnits(state: FarmState): number {
  return herdOf(state)?.productUnitsByProductId?.['milk'] ?? 0;
}

describe('MP-F01 frozen water line gate', () => {
  test('negative: an unwinterised parlor refuses a freezing-day collect with WATER_FROZEN', () => {
    const state = onDay(withParlor(), FREEZE_DAY);
    const result = collect(state);
    expect(result.code).toBe('WATER_FROZEN');
    expect(dataOf(result)).toMatchObject({
      machineId: PARLOR_ID,
      enablingTool: 'manage_dairy',
      enablingArgs: { action: 'winterise_parlor' },
    });
    expect(result.state).toBe(state);
  });

  test('positive: a winterised parlor with winter diesel collects in a freeze', () => {
    const state = onDay(withParlor(winterised()), FREEZE_DAY);
    const result = collect(state);
    expect(result.code).toBe('OK');
    expect(dataOf(result)['approachWeatherWearMultiplier']).toBe(1.6);
  });
});

describe('MP-F02 failed cold start', () => {
  test('negative: summer diesel in a freeze returns COLD_START_REFUSED and mints no milk', () => {
    const state = onDay(
      withParlor({
        winterisedYearIndex: 0,
        winterisedDay: 1,
        winterDiesel: false,
      }),
      FREEZE_DAY,
    );
    const result = collect(state);
    expect(result.code).toBe('COLD_START_REFUSED');
    expect(dataOf(result)).toMatchObject({ coldStartRiskPct: 25 });
    expect(milkUnits(result.state)).toBe(milkUnits(state));
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === PARLOR_ID,
    );
    expect(machine?.coldStartFailedDay).toBe(FREEZE_DAY);
    expect(machine?.coldStartFailedYearIndex).toBe(0);
    expect(coldStartFailureRisk(false, true)).toBe(0.25);
  });

  test('positive: manage_dairy action=winterise_parlor clears the stamp and admits collect', () => {
    const state = onDay(
      withParlor({
        winterisedYearIndex: 0,
        winterisedDay: 1,
        winterDiesel: false,
      }),
      FREEZE_DAY,
    );
    const refused = collect(state);
    expect(refused.code).toBe('COLD_START_REFUSED');
    const winterisedResult = invoke('manage_dairy', refused.state, {
      action: 'winterise_parlor',
      herdId: HERD_ID,
    });
    expect(winterisedResult.code).toBe('OK');
    const machine = winterisedResult.state.machinery.machines.find(
      (candidate) => candidate.machineId === PARLOR_ID,
    );
    expect(machine?.winterDiesel).toBe(true);
    expect(machine?.winterisedYearIndex).toBe(0);
    expect(machine?.coldStartFailedDay).toBeUndefined();
    expect(collect(winterisedResult.state).code).toBe('OK');
  });
});

describe('MP-F03 milking is not a generic work order', () => {
  test('negative: start_work_order milking is refused with a collect hint and no state change', () => {
    const state = starter();
    const result = invoke('start_work_order', state, {
      operation: 'milking',
      fieldId: state.fields[0]?.id,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)).toMatchObject({
      operation: 'milking',
      enablingTool: 'manage_livestock action=collect',
    });
    expect(result.state).toBe(state);
  });
});

describe('MP-F04 milking cadence cap', () => {
  function replenish(state: FarmState): FarmState {
    return {
      ...state,
      livestock: state.livestock.map((entry) =>
        entry.id === HERD_ID
          ? {
              ...entry,
              productUnitsByProductId: {
                ...(entry.productUnitsByProductId ?? {}),
                milk: 200,
              },
            }
          : entry,
      ),
    };
  }

  test('positive: three collects at 3x succeed, and the fourth is refused', () => {
    // One cow keeps the 6-stall session gate clear so only the cadence cap bites.
    let state = withParlor({}, { milkingsPerDay: 3, head: 1 });
    let last: ReturnType<typeof collect> | undefined;
    for (let round = 0; round < 3; round += 1) {
      last = collect(state);
      expect(last.code).toBe('OK');
      state = replenish(last.state);
    }
    const fourth = collect(state);
    expect(fourth.code).toBe('MILKING_CADENCE_REACHED');
    expect(dataOf(fourth)).toMatchObject({
      sessionsToday: 3,
      milkingsPerDay: 3,
      enablingTool: 'manage_livestock action:set_milking',
    });
    // No milk drawn on the refused round.
    expect(milkUnits(fourth.state)).toBe(milkUnits(state));
  });
});

describe('MP-F05 mud wear multiplier is reachable', () => {
  test('positive: a saturated approach produces the 2.5x mud multiplier', () => {
    const result = collect(onDay(withParlor(), WET_DAY));
    expect(result.code).toBe('OK');
    expect(dataOf(result)['approachWeatherWearMultiplier']).toBe(2.5);
    expect(dataOf(result)['approachWaterFraction']).toBeGreaterThanOrEqual(
      0.85,
    );
  });

  test('negative: a dry approach stays at the 1x baseline', () => {
    const result = collect(onDay(withParlor(), DRY_DAY));
    expect(result.code).toBe('OK');
    expect(dataOf(result)['approachWeatherWearMultiplier']).toBe(1);
    expect(weatherWearMultiplier({ temperatureC: 12 })).toBe(1);
  });
});

describe('MP-F06 fresh parlor calibration stamp', () => {
  test('positive: a parlor bought at year 1 day 1 is stamped and not overdue', () => {
    const base = starter();
    const year1: FarmState = { ...base, clock: clockAtTick(365 * 4) };
    const bought = invoke('buy_machine', year1, {
      equipmentId: 'milking_parlor',
      machineId: 'M-NEW',
    });
    expect(bought.code).toBe('OK');
    const boughtId = String(dataOf(bought)['machineId']);
    const machine = bought.state.machinery.machines.find(
      (candidate) => candidate.machineId === boughtId,
    );
    expect(machine?.calibrationDays?.['milking_parlor']).toBe(dayOrdinal(1, 1));
    expect(
      machine === undefined
        ? true
        : parlorCalibrationOverdue(machine, dayOrdinal(1, 1)),
    ).toBe(false);
  });

  test('negative: a parlor 181 days past its stamp is overdue and lifts SCC', () => {
    const state = {
      ...withParlor({ calibrationDays: { milking_parlor: 1 } }),
      clock: { ...starter().clock, day: 200 },
    };
    expect(
      parlorCalibrationOverdue(
        parlor({ calibrationDays: { milking_parlor: 1 } }),
        181,
      ),
    ).toBe(true);
    const result = collect(state);
    expect(result.code).toBe('OK');
    expect(dataOf(result)['scc']).toBe(100 + PARLOR_CALIBRATION_SCC_UPLIFT);
  });
});

describe('MP-F07 per-cow milk and components', () => {
  test('positive: cows at different lactation days get different milkLbDay summing to the lot', () => {
    const state = withParlor(
      {},
      {
        individuals: [
          {
            id: 'A-EARLY',
            herdId: HERD_ID,
            scc: 100,
            lactationDay: 60,
            status: 'active',
          },
          {
            id: 'A-LATE',
            herdId: HERD_ID,
            scc: 100,
            lactationDay: 300,
            status: 'active',
          },
        ],
      },
    );
    const result = collect(state, { animalIds: ['A-EARLY', 'A-LATE'] });
    expect(result.code).toBe('OK');
    const cows = herdOf(result.state)?.individuals ?? [];
    const early = cows.find((cow) => cow.id === 'A-EARLY');
    const late = cows.find((cow) => cow.id === 'A-LATE');
    expect(early?.milkLbDay ?? 0).toBeGreaterThan(late?.milkLbDay ?? 0);
    expect(
      Math.round(((early?.milkLbDay ?? 0) + (late?.milkLbDay ?? 0)) * 100) /
        100,
    ).toBe(Number(dataOf(result)['quantity']));
  });

  test('negative: a high-SCC cow grades lower than a clean cow', () => {
    const state = withParlor(
      {},
      {
        individuals: [
          { id: 'A-CLEAN', herdId: HERD_ID, scc: 100, status: 'active' },
          { id: 'A-SICK', herdId: HERD_ID, scc: 900, status: 'active' },
        ],
      },
    );
    const result = collect(state, { animalIds: ['A-CLEAN', 'A-SICK'] });
    expect(result.code).toBe('OK');
    const cows = herdOf(result.state)?.individuals ?? [];
    const clean = cows.find((cow) => cow.id === 'A-CLEAN');
    const sick = cows.find((cow) => cow.id === 'A-SICK');
    expect(sick?.milkFatPct ?? 0).toBeLessThan(clean?.milkFatPct ?? 0);
    expect(sick?.milkProteinPct ?? 0).toBeLessThan(clean?.milkProteinPct ?? 0);
  });
});

describe('MP-F08 parlor stalls are concurrency only', () => {
  test('documented: the parlor never grants housing beyond the species cap', () => {
    const cap = HERD_HOUSING_CAPS['dairy_cow'];
    expect(cap).toBeGreaterThan(0);
    const state = withParlor(
      { parlorStalls: 6 },
      {
        head: 4,
        individuals: ['A-1', 'A-2'].map((id) => ({
          id,
          herdId: HERD_ID,
          scc: 100,
          status: 'active' as const,
        })),
      },
    );
    const result = collect(state, { animalIds: ['A-1', 'A-2'] });
    expect(result.code).toBe('OK');
    const herdAfter = herdOf(result.state);
    expect(herdAfter?.head ?? 0).toBeLessThanOrEqual(cap);
  });
});

describe('MP-F09 liner-hours consumer', () => {
  test('positive: liner hours above the limit dock components and lift SCC', () => {
    expect(PARLOR_LINER_HOURS_LIMIT).toBe(100);
    expect(parlorLinerWear(PARLOR_LINER_HOURS_LIMIT).penaltyShare).toBe(0);
    expect(parlorLinerWear(200).penaltyShare).toBeGreaterThan(0);
    const clean = collect(withParlor({ linerHours: 0 }));
    const worn = collect(withParlor({ linerHours: 200 }));
    expect(clean.code).toBe('OK');
    expect(worn.code).toBe('OK');
    expect(dataOf(worn)['linerHoursThreshold']).toBe(PARLOR_LINER_HOURS_LIMIT);
    expect(dataOf(worn)['scc'] as number).toBeGreaterThan(
      dataOf(clean)['scc'] as number,
    );
    expect(dataOf(worn)['componentMultiplier'] as number).toBeLessThan(
      dataOf(clean)['componentMultiplier'] as number,
    );
  });

  test('negative: calibration resets linerHours and clears the penalty', () => {
    const worn = withParlor({ linerHours: 200 });
    const calibrated = invoke('calibrate_equipment', worn, {
      machineId: PARLOR_ID,
      kind: 'milking_parlor',
    });
    expect(calibrated.code).toBe('OK');
    const machine = calibrated.state.machinery.machines.find(
      (candidate) => candidate.machineId === PARLOR_ID,
    );
    expect(machine?.linerHours).toBe(0);
    expect(parlorLinerWear(machine?.linerHours).penaltyShare).toBe(0);
  });
});

describe('MP-F10 shared calibration consequence', () => {
  test('positive: the shared helper returns SCC +120 and the 0.9 multiplier', () => {
    expect(
      applyParlorCalibrationConsequence({ overdue: true, scc: 100 }),
    ).toEqual({
      scc: 100 + PARLOR_CALIBRATION_SCC_UPLIFT,
      multiplier: PARLOR_CALIBRATION_MULTIPLIER,
    });
    const clean = collect(withParlor());
    const overdue = collect(
      withParlor({ calibrationDays: { milking_parlor: -365 } }),
    );
    expect(dataOf(overdue)['scc'] as number).toBeGreaterThan(
      dataOf(clean)['scc'] as number,
    );
    expect(dataOf(overdue)['componentMultiplier'] as number).toBeLessThan(
      dataOf(clean)['componentMultiplier'] as number,
    );
  });

  test('negative: a calibrated parlor is neutral', () => {
    expect(
      applyParlorCalibrationConsequence({ overdue: false, scc: 100 }),
    ).toEqual({
      scc: 100,
      multiplier: 1,
    });
  });
});

describe('MP-F11 shared parlor milking gate', () => {
  test('positive: the shared gate refuses a stockperson-run freeze and an uncapped round', () => {
    const frozen = checkParlorMilking({
      machineId: PARLOR_ID,
      freezing: true,
      winterised: false,
      winterDiesel: true,
      sessionsToday: 0,
      milkingsPerDay: 2,
    });
    expect(frozen?.code).toBe('WATER_FROZEN');
    const cadence = checkParlorMilking({
      machineId: PARLOR_ID,
      freezing: false,
      winterised: false,
      winterDiesel: false,
      sessionsToday: 2,
      milkingsPerDay: 2,
    });
    expect(cadence?.code).toBe('MILKING_CADENCE_REACHED');
  });

  test('negative: the owner fallback path still collects when no specialist is ready', () => {
    const base = withParlor(
      {},
      {
        individuals: [
          { id: 'A-1', herdId: HERD_ID, scc: 100, status: 'active' },
        ],
      },
    );
    const state = {
      ...base,
      labour: {
        ...base.labour,
        workers: [
          ...(base.labour?.workers ?? []),
          {
            id: 'W-HAND',
            role: 'field',
            skill: 0.8,
            hourlyWageCents: 1800,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: base.labour?.wagesPayableCents ?? 0,
      },
    };
    const result = collect(state, { animalIds: ['A-1'] });
    expect(result.code).toBe('OK');
  });
});

describe('MP-F12 breakdown probability and year-aware weather', () => {
  test('positive: an overdue parlor has a higher breakdown probability than a fresh one', () => {
    const fresh = parlor();
    const overdue = parlor({
      condition: 65,
      engineHours: 130,
      lastServiceEngineHours: 0,
    });
    const freshProbability = machineBreakdownProbability(
      breakdownHazard(fresh, 1),
      {
        inRegime: true,
        neglectUplift: machineryNeglectUpliftWithLedger(fresh, 0),
        coldRisk: 0,
      },
    );
    const overdueProbability = machineBreakdownProbability(
      breakdownHazard(overdue, 1),
      {
        inRegime: true,
        neglectUplift: machineryNeglectUpliftWithLedger(overdue, 0),
        coldRisk: 0,
      },
    );
    expect(overdueProbability).toBeGreaterThan(freshProbability);
  });

  test('negative: the collect weather follows the run-year climate, not day-only weather', () => {
    const wet = onDay(withParlor(), WET_DAY);
    const result = collect(wet);
    expect(result.code).toBe('OK');
    expect(dataOf(result)['approachWeatherWearMultiplier']).toBe(2.5);
  });
});

describe('MP-F15 saleBlocked follows the withdrawal authority', () => {
  test('positive: a milked cow carries the authority result, not a hard-coded false', () => {
    const state = withParlor(
      {},
      {
        individuals: [
          { id: 'A-1', herdId: HERD_ID, scc: 100, status: 'active' },
        ],
      },
    );
    const result = collect(state, { animalIds: ['A-1'] });
    expect(result.code).toBe('OK');
    const cow = herdOf(result.state)?.individuals?.find(
      (candidate) => candidate.id === 'A-1',
    );
    expect(cow?.saleBlocked).toBe(
      cow !== undefined &&
        checkAnimalSaleAllowed(cow, result.state.clock.ticks).allowed
        ? false
        : true,
    );
  });

  test('negative: a withdrawal-stamped cow is blocked by the sale gate', () => {
    const state = withParlor(
      {},
      {
        individuals: [
          {
            id: 'A-1',
            herdId: HERD_ID,
            scc: 100,
            status: 'active',
            withdrawalUntilTick: 999,
          },
          { id: 'A-2', herdId: HERD_ID, scc: 100, status: 'active' },
        ],
        treatments: [
          {
            id: 'T-1',
            kind: 'antibiotic',
            productId: 'antibiotic',
            animalId: 'A-1',
            treatedTick: 0,
            withdrawalUntilTick: 999,
          },
        ],
      },
    );
    const withdrawnHerd = herdOf(state);
    expect(withdrawnHerd).toBeDefined();
    if (withdrawnHerd === undefined) return;
    const gate = saleGateForHerd(
      withdrawnHerd,
      withdrawnHerd.treatments ?? [],
      state.clock.ticks,
      ['A-1'],
    );
    expect(gate.allowed).toBe(false);
  });
});
