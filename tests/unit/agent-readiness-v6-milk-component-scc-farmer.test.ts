/** v6 acceptance regressions for the milk-component / SCC farmer (MC-01..MC-15). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../src/farmbench/engine/clock.ts';
import { neighbourSaleBlock } from '../../src/farmbench/engine/community.ts';
import {
  dailyMilkKg,
  dumpedMilkLossCents,
  MILK_CATALOG_BASE_CENTS_PER_LB,
  MILK_SCC_THRESHOLDS,
  milkComponentPricing,
  milkLitresToUnits,
} from '../../src/farmbench/engine/dairy-operations.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { enterpriseAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
  MachineState,
} from '../../src/farmbench/engine/state/types.ts';
import { MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  availableToolsForState,
  findTool,
} from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-milk-component-scc-farmer]]
const catalog = await loadCatalogBundle();
const SEED = 'milk-scc-acceptance';
const TANK_ID = 'M-MILK-TANK';
const PARLOR_ID = 'M-MILK-PARLOR';
const HERD_ID = 'H-MILK-DAIRY';
const OTHER_HERD_ID = 'H-MILK-OTHER';

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function milkHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: HERD_ID,
    speciesId: 'dairy_cow',
    head: 12,
    valueCents: 2_000_000,
    feedReserveKg: 500_000,
    feedReserveValueCents: 15_000_000,
    waterReserveL: 500_000,
    healthPct: 100,
    productUnits: 1_000,
    productUnitsByProductId: { milk: 1_000 },
    manureKg: 0,
    lactationDay: 120,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    tankTempC: 3,
    tankMachineId: TANK_ID,
    lastMilkDay: 1,
    lastMilkYear: 0,
    ...overrides,
  } as HerdState;
}

function parlorMachine(): MachineState {
  return {
    machineId: PARLOR_ID,
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    parlorStalls: 24,
  };
}

function tankMachine(patch: Partial<MachineState> = {}): MachineState {
  return {
    machineId: TANK_ID,
    equipmentId: 'bulk_tank',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 2_200_000,
    fullConditionValueCents: 2_200_000,
    milkCapacityL: 2_000,
    calibrationDays: { thermostat: 0 },
    ...patch,
  };
}

function dairyState(
  options: {
    herd?: Partial<HerdState>;
    withParlor?: boolean;
    tankCapacityL?: number;
    extraHerds?: readonly HerdState[];
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const machines = [...base.machinery.machines];
  if (options.withParlor === true) machines.push(parlorMachine());
  if (options.tankCapacityL !== undefined) {
    machines.push(tankMachine({ milkCapacityL: options.tankCapacityL }));
  }
  return {
    ...base,
    machinery: { ...base.machinery, machines },
    livestock: [
      ...base.livestock,
      milkHerd(options.herd),
      ...(options.extraHerds ?? []),
    ],
  };
}

function milkLot(
  quantity: number,
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id: 'L-MILK-ACCEPTANCE',
    productId: 'milk',
    quantity,
    unit: 'lb',
    valueCents: Math.round(quantity * 19),
    milkFatPct: 3.6,
    milkProteinPct: 3.05,
    scc: 80,
    netPriceMultiplier: 1,
    tankTempC: 3,
    origin: { herdId: HERD_ID, day: 1, yearIndex: 0 },
    sourceHerdId: HERD_ID,
    ...overrides,
  } as FarmState['inventory'][number];
}

function foodBankId(state: FarmState): string {
  const neighbour = state.neighbours?.find(
    (entry) => entry.kind === 'food_bank',
  );
  if (neighbour === undefined) throw new Error('food bank neighbour missing');
  return neighbour.id;
}

function runTick(state: FarmState, phase: 'morning' | 'night' = 'morning') {
  const completedClock = clockAtTick(
    (state.clock.yearIndex * 365 + state.clock.day - 1) * 4 +
      PHASES.indexOf(phase),
  );
  return createLivestockSystem(catalog.animals).run(state, {
    completedClock,
    seed: SEED,
  }) as FarmState;
}

describe('MC-07 lactation curve authority', () => {
  test('the dead lactationCurveFraction export is removed and dailyMilkKg stays on the Wood curve', async () => {
    const mod = (await import(
      '../../src/farmbench/engine/dairy-operations.ts'
    )) as Record<string, unknown>;
    expect('lactationCurveFraction' in mod).toBe(false);
    const cow = {
      id: 'cow-1',
      daysInMilk: 150,
      peakYieldKg: 30,
      somaticCellCount: 100,
      mastitisCases: 0,
    };
    expect(dailyMilkKg({ ...cow, daysInMilk: 0 })).toBe(0);
    expect(dailyMilkKg({ ...cow, daysInMilk: 305 })).toBe(0);
    expect(dailyMilkKg(cow)).toBeGreaterThan(0);
  });
});

describe('MC-05 single SCC ladder', () => {
  test('collect keeps the 400-750k penalty band and dumps only at the published limit', () => {
    const penalized = invoke(
      'manage_livestock',
      dairyState({
        withParlor: true,
        tankCapacityL: 2_000,
        herd: { scc: 450, productUnits: 1_000 },
      }),
      { action: 'collect', product: 'milk', herdId: HERD_ID },
    );
    expect(penalized.code).toBe('OK');

    const dumped = invoke(
      'manage_livestock',
      dairyState({
        withParlor: true,
        tankCapacityL: 2_000,
        herd: { scc: MILK_SCC_THRESHOLDS.limit, productUnits: 1_000 },
      }),
      { action: 'collect', product: 'milk', herdId: HERD_ID },
    );
    expect(dumped.code).toBe('SCC_DUMPED');
    expect(String(dataOf(dumped)['reason'] ?? '')).toContain('750');
  });

  test('get_herd_status advertises the live SCC ladder, not stale 200k/400k tiers', () => {
    const description = findTool('get_herd_status')?.description ?? '';
    expect(description).not.toContain('200k/400k');
    expect(description).toContain('750k');
  });
});

describe('MC-03 single bulk-tank temperature authority', () => {
  test('collect gates on the hottest shared tank, not the bound herd alone', () => {
    const coldHerd = milkHerd({
      id: HERD_ID,
      tankTempC: 3,
      productUnits: 1_000,
    });
    const warmHerd = milkHerd({
      id: OTHER_HERD_ID,
      head: 40,
      tankTempC: 10,
      productUnits: 0,
    });
    const state = dairyState({
      withParlor: true,
      tankCapacityL: 2_000,
      herd: coldHerd,
      extraHerds: [warmHerd],
    });
    const refused = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: HERD_ID,
    });
    expect(refused.code).toBe('COOLER_FAILURE');
  });

  test('two cold herds collect normally', () => {
    const coldHerd = milkHerd({ id: HERD_ID, tankTempC: 3 });
    const otherCold = milkHerd({
      id: OTHER_HERD_ID,
      tankTempC: 3,
      productUnits: 0,
    });
    const state = dairyState({
      withParlor: true,
      tankCapacityL: 2_000,
      herd: coldHerd,
      extraHerds: [otherCold],
    });
    const collected = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: HERD_ID,
    });
    expect(collected.code).toBe('OK');
  });
});

describe('MC-04 bulk-tank capacity gate and invariant', () => {
  test('1900 L used refuses a 200 L draw but accepts a 100 L draw', () => {
    const makeState = (drawLitres: number) => {
      const drawLb = Math.floor(milkLitresToUnits(drawLitres));
      const state = dairyState({
        withParlor: true,
        tankCapacityL: 2_000,
        herd: {
          productUnits: drawLb,
          productUnitsByProductId: { milk: drawLb },
        },
      });
      return {
        ...state,
        inventory: [milkLot(Math.round(milkLitresToUnits(1_900)))],
      };
    };
    const refused = invoke('manage_livestock', makeState(200), {
      action: 'collect',
      product: 'milk',
      herdId: HERD_ID,
    });
    expect(refused.code).toBe('TANK_FULL');
    expect(Number(dataOf(refused)['requiredL'])).toBeGreaterThan(199);

    const accepted = invoke('manage_livestock', makeState(100), {
      action: 'collect',
      product: 'milk',
      herdId: HERD_ID,
    });
    expect(accepted.code).toBe('OK');
    expect(() => assertStateInvariants(accepted.state)).not.toThrow();
  });

  test('the invariant rejects a forged over-capacity bulk tank', () => {
    const state = {
      ...dairyState({ tankCapacityL: 2_000, herd: { productUnits: 0 } }),
      inventory: [milkLot(Math.ceil(milkLitresToUnits(2_100)))],
    };
    expect(() => assertStateInvariants(state)).toThrow(/exceeds capacity/);
  });

  test('the Night clamp posts a real loss for overflow instead of discarding it', () => {
    const state = dairyState({
      tankCapacityL: 2_000,
      herd: { head: 800, productUnits: 0, productUnitsByProductId: {} },
    });
    const after = runTick(state);
    expect(
      after.ledger.postings.some((posting) =>
        posting.memo.includes('tank capacity overflow'),
      ),
    ).toBe(true);
  });
});

describe('MC-13 milk collect unit', () => {
  test('unit=kg is refused naming lb; the default lb collect still settles', () => {
    const state = dairyState({
      withParlor: true,
      tankCapacityL: 2_000,
      herd: { productUnits: 1_000 },
    });
    const refused = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      unit: 'kg',
      herdId: HERD_ID,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(dataOf(refused)['unit']).toBe('lb');

    const lb = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: HERD_ID,
    });
    expect(lb.code).toBe('OK');
    expect(dataOf(lb)['unit']).toBe('lb');
  });
});

describe('MC-06 alternate milk outlets enforce SCC and cold-chain gates', () => {
  test('neighbourSaleBlock refuses a high-SCC milk lot with SCC_REJECTED', () => {
    const state = dairyState({
      tankCapacityL: 2_000,
      herd: { productUnits: 0 },
    });
    const lot = milkLot(100, { scc: MILK_SCC_THRESHOLDS.limit, tankTempC: 3 });
    const block = neighbourSaleBlock(state, 'milk', lot, SEED);
    expect(block?.code).toBe('SCC_REJECTED');
  });

  test('donating a warm full-dump milk lot is refused and the standing does not move', () => {
    const state = {
      ...dairyState({
        tankCapacityL: 2_000,
        herd: { productUnits: 0, tankTempC: 9 },
      }),
      inventory: [milkLot(100, { tankTempC: 9 })],
    };
    const foodBank = foodBankId(state);
    const before = state.neighbours?.find(
      (entry) => entry.id === foodBank,
    )?.standing;
    const refused = invoke('donate', state, {
      neighbourId: foodBank,
      product: 'milk',
      quantity: 50,
      actingAs: 'W-owner',
    });
    expect(refused.code).toBe('COOLER_FAILURE');
    const after = refused.state.neighbours?.find(
      (entry) => entry.id === foodBank,
    )?.standing;
    expect(after).toBe(before);
  });

  test('a clean, cold, traceable milk lot still donates', () => {
    const state = {
      ...dairyState({ tankCapacityL: 2_000, herd: { productUnits: 0 } }),
      inventory: [milkLot(100, { scc: 80, tankTempC: 3 })],
    };
    const foodBank = foodBankId(state);
    const donated = invoke('donate', state, {
      neighbourId: foodBank,
      product: 'milk',
      quantity: 50,
      actingAs: 'W-owner',
    });
    expect(donated.code).toBe('OK');
    expect(Number(dataOf(donated)['standingGain'] ?? 0)).toBeGreaterThan(0);
  });
});

describe('MC-08 cooler-capacity readouts use the effective cooler authority', () => {
  test('an unbound cooler seam reports the default 1.5 capacity in both readouts', () => {
    const state = dairyState({ tankCapacityL: 2_000 });
    const status = invoke('get_herd_status', state, { herdId: HERD_ID });
    expect(status.code).toBe('OK');
    const herdRows = dataOf(status)['herds'] as readonly Record<
      string,
      unknown
    >[];
    const dairy = herdRows[0]?.['dairy'] as Record<string, unknown> | undefined;
    expect(dairy?.['coolerCapacityCPerTick']).toBe(1.5);

    const dairyStatus = invoke('get_dairy_status', state, { herdId: HERD_ID });
    expect(dairyStatus.code).toBe('OK');
    const cooler = dataOf(dairyStatus)['cooler'] as
      | Record<string, unknown>
      | undefined;
    expect(cooler?.['capacityCPerTick']).toBe(1.5);
  });
});

describe('MC-09 enterpriseAlerts includes a power-outage cooler failure', () => {
  test('power down raises the COOLER alert naming manage_dairy', () => {
    const state = {
      ...dairyState({ tankCapacityL: 2_000 }),
      extendedSystems: {
        ...dairyState({ tankCapacityL: 2_000 }).extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 3,
        },
      },
    };
    const alerts = enterpriseAlerts(state);
    const coolerAlert = alerts.find(
      (alert) => alert.id === `dairy:${HERD_ID}:COOLER`,
    );
    expect(coolerAlert?.enablingTool).toBe('manage_dairy');
  });
});

describe('MC-10 dry_off and set_milking are advertised actions', () => {
  test('MANAGE_LIVESTOCK_ACTIONS includes dry_off and set_milking', () => {
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('dry_off');
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('set_milking');
  });
});

describe('MC-11 component test stamp is written', () => {
  test('run_herd_diagnostic kind=scc stamps componentTestYearIndex/Day and the observation exposes it', () => {
    const state = dairyState({ tankCapacityL: 2_000, herd: { scc: 100 } });
    const scheduled = invoke('schedule_health_programme', state, {
      herdId: HERD_ID,
      kind: 'scc',
    });
    expect(scheduled.code).toBe('OK');
    const diagnostic = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: HERD_ID,
      kind: 'scc',
    });
    expect(diagnostic.code).toBe('OK');
    const herd = diagnostic.state.livestock.find(
      (entry) => entry.id === HERD_ID,
    );
    expect(herd?.componentTestYearIndex).toBe(diagnostic.state.clock.yearIndex);
    expect(herd?.componentTestDay).toBe(diagnostic.state.clock.day);

    const observation = buildObservation(diagnostic.state, { seed: SEED });
    const rows = (
      observation as unknown as { herds?: readonly Record<string, unknown>[] }
    ).herds;
    const row = rows?.find((entry) => entry['id'] === HERD_ID);
    const milk = row?.['milk'] as Record<string, unknown> | undefined;
    expect(milk?.['testedYearIndex']).toBe(diagnostic.state.clock.yearIndex);
    expect(milk?.['testedDay']).toBe(diagnostic.state.clock.day);
  });
});

describe('MC-12 dump loss uses the catalogue milk base', () => {
  test('a 100 lb full dump posts 100 x 19 x component multiplier', () => {
    const pricing = milkComponentPricing({
      fatPct: 3.5,
      proteinPct: 3.0,
      scc: 100,
    });
    const expected = Math.round(
      100 * MILK_CATALOG_BASE_CENTS_PER_LB * pricing.netMultiplier,
    );
    expect(
      dumpedMilkLossCents({
        productUnits: 100,
        fatPct: 3.5,
        proteinPct: 3.0,
        scc: 100,
      }),
    ).toBe(expected);
    expect(MILK_CATALOG_BASE_CENTS_PER_LB).toBe(19);
  });
});

describe('MC-14 milk_test requires a livestock/dairy prerequisite', () => {
  test('available only when a dairy herd exists and a direct call returns UNKNOWN_ID without one', () => {
    const base = buildStartingState(catalog);
    const noDairy = {
      ...base,
      livestock: base.livestock.filter(
        (herd) => herd.speciesId !== 'dairy_cow',
      ),
    };
    expect(
      availableToolsForState(noDairy, 'M').some(
        (tool) => tool.name === 'milk_test',
      ),
    ).toBe(false);
    const withDairy = dairyState({ tankCapacityL: 2_000 });
    expect(
      availableToolsForState(withDairy, 'M').some(
        (tool) => tool.name === 'milk_test',
      ),
    ).toBe(true);
    const direct = invoke('milk_test', { ...noDairy, livestock: [] }, {});
    expect(direct.code).toBe('UNKNOWN_ID');
  });
});

describe('MC-15 warm-tank dump share applies once', () => {
  test('accrual is not scaled by the graded dump share', () => {
    const cold = dairyState({
      tankCapacityL: 2_000,
      herd: { tankTempC: 4, productUnits: 1_000 },
    });
    const warm = dairyState({
      tankCapacityL: 2_000,
      herd: { tankTempC: 6, productUnits: 1_000 },
    });
    const coldAfter = runTick(cold);
    const warmAfter = runTick(warm);
    const coldHerd = coldAfter.livestock.find((herd) => herd.id === HERD_ID);
    const warmHerd = warmAfter.livestock.find((herd) => herd.id === HERD_ID);
    expect(warmHerd?.productUnits).toBe(coldHerd?.productUnits);
  });

  test('settlement applies the 0.4 graded cut exactly once', () => {
    const cold = {
      ...dairyState({
        tankCapacityL: 2_000,
        herd: { tankTempC: 4, productUnits: 0 },
      }),
      inventory: [milkLot(100, { tankTempC: 4 })],
    };
    const warm = {
      ...dairyState({
        tankCapacityL: 2_000,
        herd: { tankTempC: 6, productUnits: 0 },
      }),
      inventory: [milkLot(100, { tankTempC: 6 })],
    };
    const coldSale = invoke('sell_product', cold, {
      product: 'milk',
      quantity: 100,
    });
    const warmSale = invoke('sell_product', warm, {
      product: 'milk',
      quantity: 100,
    });
    expect(coldSale.code).toBe('OK');
    expect(warmSale.code).toBe('OK');
    const coldRevenue = Number(dataOf(coldSale)['revenueCents']);
    const warmRevenue = Number(dataOf(warmSale)['revenueCents']);
    expect(
      Math.abs(warmRevenue - Math.round(coldRevenue * 0.6)),
    ).toBeLessThanOrEqual(20);
  });
});
