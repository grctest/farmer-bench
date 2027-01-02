/** Acceptance regressions for the fuel-tank / well-water readiness fixes (FTW-01..FTW-15). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { structuresWearNight } from '../../../src/farmbench/engine/finance/structure-wear-night.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_BULK_DISCOUNT_TIERS,
  tankLeakLossLitres,
} from '../../../src/farmbench/engine/fuel-pricing.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  applyStructureConditionWrite,
  assetFullConditionValueCents,
  dieselQuoteCentsPerL,
  FUEL_TANK_RESERVE_L,
  fuelTankLeakLitres,
  lowFuelReserveObservation,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeDetailedNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWaterOpsNight,
  checkStockWater,
  STOCK_WATER_ICE_BREAKING_CENTS,
  STOCK_WATER_PUMPING_CENTS_PER_L,
  TROUGH_HEATER_NIGHTLY_ENERGY_CENTS,
  waterSystemStatus,
} from '../../../src/farmbench/engine/water-operations.ts';
import { TOOL_ARG_KEYS_BY_NAME } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-fuel-tank-and-water-system]]
const catalog = await loadCatalogBundle();
const SEED = 'equipment-fuel-tank-and-water-system';
const COLD_DAY = 307;
const WARM_DAY = 33;
const context: ToolInvocationContext = { catalog, seed: SEED };

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, context);
}

interface ToolData {
  readonly [key: string]: unknown;
  readonly costCents?: number;
  readonly feeCents?: number;
  readonly hours?: number;
  readonly tMinC?: number;
  readonly grossCents?: number;
  readonly transportCents?: number;
  readonly ignoredArgs?: readonly string[];
  readonly structureId?: string;
  readonly structureCondition?: number;
  readonly structureCapacityL?: number;
  readonly delivery?: unknown;
}

function dataOf(result: ToolInvocationResult): ToolData {
  return result.data as ToolData;
}

function fuelView(state: FarmState) {
  const fuel = buildObservation(state, { seed: SEED }).v6?.fuel;
  if (fuel === undefined) throw new Error('missing v6 fuel view');
  return fuel;
}

function structureOf(state: FarmState, id: string) {
  const found = state.structures.find((item) => item.id === id);
  if (found === undefined) throw new Error(`missing structure ${id}`);
  return found;
}

function withStructure(
  state: FarmState,
  id: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    structures: state.structures.map((item) =>
      item.id === id
        ? ({ ...item, ...patch } as FarmState['structures'][number])
        : item,
    ),
  };
}

function withDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day, yearIndex: 0 } };
}

function withoutDiesel(state: FarmState): FarmState {
  return {
    ...state,
    inventory: state.inventory.filter((lot) => lot.productId !== 'diesel'),
  };
}

function nightClock(day: number) {
  return { ...clockAtTick((day - 1) * 4 + 3), day };
}

function herdNight(): FarmState {
  const state = base();
  return {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      waterReserveL: 5,
      feedReserveKg: 1_000,
    })),
    notices: [],
  };
}

describe('FTW-01 / FTW-05 fuel observation and quote are live', () => {
  test('observation reports real diesel litres, reserve states and a 120c base quote', () => {
    const state = base();
    const fuel = fuelView(state);
    expect(fuel.yardDieselL).toBe(
      state.inventory
        .filter((lot) => lot.productId === 'diesel')
        .reduce((sum, lot) => sum + lot.quantity, 0),
    );
    expect(fuel.machines.length).toBeGreaterThan(0);
    expect(
      fuel.machines.every((row) => row.reserveL === FUEL_TANK_RESERVE_L),
    ).toBe(true);
    expect(fuel.lowReserveCount).toBe(0);
    expect(fuel.quoteCentsPerL).toBe(DIESEL_PRICE_CENTS_PER_L);
  });

  test('a drained machine is the only low-reserve row after a refuel consumes the lot', () => {
    let state = base();
    const before = fuelView(state);
    const yardBefore = before.yardDieselL;
    const refuel = invoke('refuel', state, { litres: 100 });
    expect(refuel.code).toBe('OK');
    state = refuel.state;
    const after = fuelView(state);
    expect(after.yardDieselL).toBe(yardBefore);
    const drained = state.machinery.machines[0];
    if (drained === undefined) throw new Error('missing machine');
    const lowState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine, index) =>
          index === 0
            ? { ...machine, fuelTankL: FUEL_TANK_RESERVE_L }
            : machine,
        ),
      },
    };
    const low = fuelView(lowState);
    expect(low.lowReserveCount).toBe(before.lowReserveCount + 1);
    expect(low.machines[0]?.alertCode).toBe('FUEL_RESERVE_LOW');
    expect(lowFuelReserveObservation(drained).usableL).toBeGreaterThan(0);
  });

  test('catalog authority: the published diesel row equals the fallback base', () => {
    const product = catalog.products.products.find(
      (item) => item.id === 'diesel',
    );
    expect(product?.base_price.amount_cents).toBe(DIESEL_PRICE_CENTS_PER_L);
    expect(
      dieselQuoteCentsPerL({
        catalogProduct: product,
        yearIndex: 0,
        day: WARM_DAY,
      }),
    ).toBe(DIESEL_PRICE_CENTS_PER_L);
  });
});

describe('FTW-02 / FTW-10 water value paths are state-derived', () => {
  test('repair posts the state-derived cost and ignores a caller price override', () => {
    const state = base();
    const structure = structureOf(state, 'water_system');
    const expected = Math.max(
      25_000,
      Math.round(
        (assetFullConditionValueCents(structure) *
          (100 - structure.condition)) /
          100,
      ),
    );
    const result = invoke('manage_livestock', state, {
      action: 'water',
      herdId: 'H-001',
      waterAction: 'repair',
      costCents: 1,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result).costCents).toBe(expected);
    expect(dataOf(result).ignoredArgs).toContain('costCents');
    expect(structureOf(result.state, 'water_system').condition).toBe(100);
    expect(state.finance.cashCents - result.state.finance.cashCents).toBe(
      expected,
    );
  });

  test('test and thaw ignore caller fee, temperature and hours', () => {
    const state = base();
    const test = invoke('manage_livestock', state, {
      action: 'water',
      herdId: 'H-001',
      waterAction: 'test',
      feeCents: 1,
      tMinC: 25,
    });
    expect(test.code).toBe('OK');
    expect(dataOf(test).feeCents).toBe(750);
    expect(dataOf(test).ignoredArgs).toContain('feeCents');
    expect(dataOf(test).ignoredArgs).toContain('tMinC');
    expect(dataOf(test).tMinC).toBeUndefined();
    const thaw = invoke('manage_livestock', state, {
      action: 'water',
      herdId: 'H-001',
      waterAction: 'thaw',
      hours: 0,
    });
    expect(thaw.code).toBe('OK');
    expect(dataOf(thaw).hours).toBe(1);
    expect(dataOf(thaw).ignoredArgs).toContain('hours');
  });

  test('water sub-action keys are expressible for both livestock tools', () => {
    for (const name of ['manage_livestock', 'manage_water']) {
      const keys = TOOL_ARG_KEYS_BY_NAME[name] ?? [];
      expect(keys).toContain('waterAction');
      expect(keys).toContain('nitratePpm');
      expect(keys).toContain('salinityPpt');
    }
  });
});

describe('FTW-03 / FTW-04 / FTW-13 stock water is a live engine gate', () => {
  test('a failed system zeroes usable supply and names repair_structure in the tick', () => {
    const state = withStructure(herdNight(), 'water_system', {
      condition: 0,
    });
    const status = waterSystemStatus(
      state,
      state.livestock[0]!,
      SEED,
      COLD_DAY,
    );
    expect(status.failed).toBe(true);
    expect(status.supplyL).toBe(0);
    const system = createLivestockSystem(catalog.animals);
    const next = system.run(state, {
      completedClock: nightClock(COLD_DAY),
      seed: SEED,
    }) as FarmState;
    expect(
      next.notices.some((item) => item.code === 'WATER_SYSTEM_FAILED'),
    ).toBe(true);
  });

  test('frozen stock water is discounted on a cold day and a heater clears it', () => {
    const system = createLivestockSystem(catalog.animals);
    const cold = system.run(herdNight(), {
      completedClock: nightClock(COLD_DAY),
      seed: SEED,
    }) as FarmState;
    expect(
      cold.notices.some((item) => item.code === 'STOCK_WATER_FROZEN'),
    ).toBe(true);
    const heated: FarmState = {
      ...herdNight(),
      extendedSystems: {
        ...(herdNight().extendedSystems ?? {}),
        waterOps: {
          frostArms: [],
          troughChecks: [],
          heatedTroughs: ['H-001'],
        },
      },
    };
    const warm = system.run(heated, {
      completedClock: nightClock(COLD_DAY),
      seed: SEED,
    }) as FarmState;
    expect(
      warm.notices.some((item) => item.code === 'STOCK_WATER_FROZEN'),
    ).toBe(false);
    expect(
      waterSystemStatus(heated, heated.livestock[0]!, SEED, COLD_DAY)
        .freezeFraction,
    ).toBe(0);
  });

  test('check_stock_water charges ice breaking on a frozen round and stamps a clear round', () => {
    const state = base();
    const frozen = checkStockWater(state, 'H-001', nightClock(COLD_DAY), SEED);
    expect(frozen.ok).toBe(true);
    expect(frozen.data?.costCents).toBe(STOCK_WATER_ICE_BREAKING_CENTS);
    expect(
      frozen.state.notices.some((item) => item.code === 'STOCK_WATER_FROZEN'),
    ).toBe(true);
    const clear = checkStockWater(state, 'H-001', nightClock(WARM_DAY), SEED);
    expect(clear.data?.costCents).toBe(0);
    expect(clear.state.livestock[0]?.stockWaterClearDay).toBe(WARM_DAY);
  });
});

describe('FTW-06 / FTW-08 / FTW-14 resale and NAV use one full basis', () => {
  test('opening tank realizes the advertised figure and ignores caller freight', () => {
    const state = base();
    const structure = structureOf(state, 'fuel_tank');
    expect(structure.fullResaleValueCents).toBe(
      Math.round(structure.resaleValueCents / (structure.condition / 100)),
    );
    const sale = invoke('sell_structure', withoutDiesel(state), {
      structureId: 'fuel_tank',
    });
    expect(sale.code).toBe('OK');
    expect(dataOf(sale).grossCents).toBe(300_000);
    const padded = invoke('sell_structure', withoutDiesel(state), {
      structureId: 'fuel_tank',
      transportCents: 999_999_999,
    });
    expect(dataOf(padded).grossCents).toBe(dataOf(sale).grossCents);
    expect(dataOf(padded).transportCents).toBe(dataOf(sale).transportCents);
  });

  test('NAV credits the full basis and wear recomputes the current resale once', () => {
    const state = base();
    const onlyTank: FarmState = {
      ...state,
      structures: state.structures.filter((item) => item.id === 'fuel_tank'),
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: {
          ...state.extendedSystems?.infrastructure,
          assets: [],
        },
      },
    };
    const nav = computeDetailedNav(onlyTank);
    expect(nav.structures).toBe(375_000);
    const worn = structuresWearNight(onlyTank, {
      clock: { ...onlyTank.clock, day: 30 },
      seed: SEED,
      inspectionProbability: 0,
    });
    const tank = structureOf(worn, 'fuel_tank');
    expect(tank.condition).toBe(79.5);
    expect(tank.resaleValueCents).toBe(298_125);
    expect(tank.fullResaleValueCents).toBe(375_000);
  });
});

describe('FTW-07 flood protection is gated and priced', () => {
  test('no flood forecast rejects protection without a paid override', () => {
    const state = base();
    const rejected = invoke('protect_flood_assets', state, {
      assetId: 'water_system',
    });
    expect(rejected.code).toBe('NO_FLOOD');
    expect(rejected.state).toBe(state);
    const paid = invoke('protect_flood_assets', state, {
      assetId: 'water_system',
      payForSandbags: true,
    });
    expect(paid.code).toBe('OK');
    expect(
      state.finance.cashCents - paid.state.finance.cashCents,
    ).toBeGreaterThan(0);
    expect(structureOf(paid.state, 'water_system').floodProtected).toBe(true);
  });
});

describe('FTW-09 partial repair keeps the full-condition basis and flags', () => {
  test('a condition write preserves flood protection and stamps the basis', () => {
    const state = base();
    const protectedStructure = withStructure(state, 'water_system', {
      floodProtected: true,
      stormDamagePct: 25,
    });
    const repaired = applyStructureConditionWrite(
      structureOf(protectedStructure, 'water_system'),
      80,
    );
    expect(repaired.floodProtected).toBe(true);
    expect(repaired.condition).toBe(80);
    expect(repaired.resaleValueCents).toBe(
      Math.round((repaired.fullResaleValueCents * 80) / 100),
    );
  });
});

describe('FTW-11 / FTW-12 yard diesel and delivery horizon', () => {
  test('opening diesel is bound to the tank and blocks its sale while on hand', () => {
    const state = base();
    const lot = state.inventory.find((item) => item.id === 'L-001');
    expect(lot?.productId).toBe('diesel');
    expect(lot?.storageStructureId).toBe('fuel_tank');
    const sale = invoke('sell_structure', state, { structureId: 'fuel_tank' });
    expect(sale.code).toBe('PRECONDITION_FAILED');
    expect(sale.state).toBe(state);
  });

  test('capacity rejection names the structure and its current condition', () => {
    const state = base();
    const rejected = invoke('refuel', state, { litres: 2_500 });
    expect(rejected.code).toBe('TANK_CAPACITY');
    expect(dataOf(rejected).structureId).toBe('fuel_tank');
    expect(dataOf(rejected).structureCondition).toBe(80);
    expect(dataOf(rejected).structureCapacityL).toBe(2_000);
  });

  test('a day-365 order is rejected and a day-100 order queues for day 101', () => {
    const state = base();
    const late = invoke('refuel', withDay(state, 365), { litres: 100 });
    expect(late.code).toBe('LIMIT_REACHED');
    expect(late.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(late.state.scheduled.length).toBe(state.scheduled.length);
    const early = invoke('refuel', withDay(state, 100), { litres: 100 });
    expect(early.code).toBe('OK');
    const delivery = dataOf(early).delivery as { readonly dueDay: number };
    expect(delivery.dueDay).toBe(101);
    expect(
      FUEL_BULK_DISCOUNT_TIERS.some((tier) => tier.discountRate === 0.02),
    ).toBe(true);
  });

  test('FB-11-06: the water system cannot be sold while a herd lives and its absence supplies zero', () => {
    const state = base();
    const blocked = invoke('sell_structure', state, {
      structureId: 'water_system',
    });
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(blocked)['enablingTool']).toBe('sell_livestock');
    expect(
      blocked.state.structures.some((entry) => entry.id === 'water_system'),
    ).toBe(true);

    const empty: FarmState = { ...state, livestock: [] };
    const sold = invoke('sell_structure', empty, {
      structureId: 'water_system',
    });
    expect(sold.code).toBe('OK');
    expect(
      sold.state.structures.some((entry) => entry.id === 'water_system'),
    ).toBe(false);

    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const status = waterSystemStatus(sold.state, herd, SEED, state.clock.day);
    expect(status.supplyL).toBe(0);
  });
});

describe('F-12-01 a yard tank leak draws, prices and restores one litre authority', () => {
  test('condition 20 draws 40 L, posts 82,000c and restores the lot to its pre-leak level', () => {
    const state = base();
    const worn: FarmState = {
      ...state,
      machinery: { ...state.machinery, machines: [] },
      structures: state.structures.map((structure) =>
        structure.id === 'fuel_tank'
          ? { ...structure, condition: 20 }
          : structure,
      ),
    };
    const dieselBefore = worn.inventory.find(
      (lot) => lot.productId === 'diesel',
    );
    if (dieselBefore === undefined) throw new Error('missing diesel lot');
    const cashBefore = worn.finance.cashCents;
    const clock = { ...worn.clock, day: 50, phase: 'night' as const };
    const next = createMachinerySystem().run(worn, {
      completedClock: clock,
      seed: SEED,
    });
    const dieselAfter = next.inventory.find(
      (lot) => lot.productId === 'diesel',
    );
    expect(dieselAfter?.quantity).toBe(dieselBefore.quantity);
    expect(next.finance.cashCents).toBe(cashBefore - 82_000);
    const notice = next.notices.find(
      (candidate) => candidate.code === 'FUEL_TANK_LEAK',
    );
    expect(notice?.message).toContain('40 L drawn');
    expect(notice?.message).toContain('40 L restored');
    expect(
      next.ledger.postings.some((posting) =>
        posting.memo.startsWith('Yard fuel tank leak'),
      ),
    ).toBe(true);
  });

  test('condition 100 does not draw, post or notice', () => {
    const state = base();
    const sound: FarmState = {
      ...state,
      machinery: { ...state.machinery, machines: [] },
      structures: state.structures.map((structure) =>
        structure.id === 'fuel_tank'
          ? { ...structure, condition: 100 }
          : structure,
      ),
    };
    const dieselBefore = sound.inventory.find(
      (lot) => lot.productId === 'diesel',
    );
    const cashBefore = sound.finance.cashCents;
    const clock = { ...sound.clock, day: 50, phase: 'night' as const };
    const next = createMachinerySystem().run(sound, {
      completedClock: clock,
      seed: SEED,
    });
    expect(
      next.inventory.find((lot) => lot.productId === 'diesel')?.quantity,
    ).toBe(dieselBefore?.quantity);
    expect(next.finance.cashCents).toBe(cashBefore);
    expect(
      next.notices.some((candidate) => candidate.code === 'FUEL_TANK_LEAK'),
    ).toBe(false);
  });
});

describe('FTW implementation regressions (yard tank gate, water gate, repair, quotes)', () => {
  test('FTW-01: selling an empty fuel_tank refuses yard refuel with FUEL_TANK_MISSING', () => {
    const empty = withoutDiesel(base());
    const sold = invoke('sell_structure', empty, {
      structureId: 'fuel_tank',
    });
    expect(sold.code).toBe('OK');
    const refuel = invoke('refuel', sold.state, { litres: 100 });
    expect(refuel.code).toBe('FUEL_TANK_MISSING');
    expect(refuel.state.finance.cashCents).toBe(sold.state.finance.cashCents);
    expect(
      refuel.state.scheduled.some((item) => item.kind === 'fuel_delivery'),
    ).toBe(false);
  });

  test('FTW-02: waterSystemStatus fails at the shared 20-point threshold and derates supply', () => {
    const broken = withStructure(base(), 'water_system', { condition: 19 });
    const brokenHerd = {
      ...broken,
      livestock: broken.livestock.map((herd) => ({
        ...herd,
        waterReserveL: 500,
      })),
    };
    const brokenStatus = waterSystemStatus(
      brokenHerd,
      brokenHerd.livestock[0]!,
      SEED,
      33,
    );
    expect(brokenStatus.failed).toBe(true);
    expect(brokenStatus.supplyL).toBe(0);
    const alive = withStructure(brokenHerd, 'water_system', {
      condition: 21,
    });
    const aliveStatus = waterSystemStatus(alive, alive.livestock[0]!, SEED, 33);
    expect(aliveStatus.failed).toBe(false);
    expect(aliveStatus.supplyL).toBeGreaterThan(0);
    expect(aliveStatus.capacityFarmsteads).toBe(1);
  });

  test('FTW-03/FTW-09: repair_structure restores an opening utility and the water gate names it', () => {
    const damaged = withStructure(base(), 'fuel_tank', { condition: 40 });
    const cashBefore = damaged.finance.cashCents;
    const repaired = invoke('repair_structure', damaged, {
      structureId: 'fuel_tank',
      conditionGain: 20,
    });
    expect(repaired.code).toBe('OK');
    expect(structureOf(repaired.state, 'fuel_tank').condition).toBe(60);
    expect(repaired.state.finance.cashCents).toBeLessThan(cashBefore);
    const failedWater = withStructure(base(), 'water_system', {
      condition: 10,
    });
    const blocked = invoke('manage_livestock', failedWater, {
      action: 'water',
      herdId: 'H-001',
      waterAction: 'fill',
      quantityL: 10,
    });
    expect(blocked.code).toBe('PREREQUISITE');
    expect(dataOf(blocked).enablingTool).toBe('repair_structure');
  });

  test('FTW-04: get_structure_status publishes the net sale proceeds', () => {
    const status = invoke('get_structure_status', base(), {
      structureId: 'fuel_tank',
    });
    expect(status.code).toBe('OK');
    const row = (
      status.data as {
        structures: readonly {
          saleQuoteCents: number;
          saleCommissionCents: number;
          saleTransportCents: number;
          netProceedsCents: number;
        }[];
      }
    ).structures[0]!;
    expect(row.saleQuoteCents).toBe(300_000);
    expect(row.saleCommissionCents).toBe(9_000);
    expect(row.saleTransportCents).toBe(15_000);
    expect(row.netProceedsCents).toBe(276_000);
  });

  test('FTW-05: stock-water fill charges pumping and a heater posts nightly energy once', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const filled = invoke('manage_livestock', state, {
      action: 'water',
      herdId: 'H-001',
      waterAction: 'fill',
      quantityL: 10,
    });
    expect(filled.code).toBe('OK');
    expect(dataOf(filled).costCents).toBe(10 * STOCK_WATER_PUMPING_CENTS_PER_L);
    expect(filled.state.finance.cashCents).toBe(
      cashBefore - 10 * STOCK_WATER_PUMPING_CENTS_PER_L,
    );
    const heated: FarmState = {
      ...state,
      extendedSystems: {
        ...(state.extendedSystems ?? {}),
        waterOps: {
          frostArms: [],
          troughChecks: [],
          heatedTroughs: ['H-001'],
        },
      },
    };
    const clock = { ...clockAtTick(3), day: 1, phase: 'night' as const };
    const night = advanceWaterOpsNight(heated, clock, SEED);
    expect(night.finance.cashCents).toBe(
      heated.finance.cashCents - TROUGH_HEATER_NIGHTLY_ENERGY_CENTS,
    );
    const again = advanceWaterOpsNight(night, clock, SEED);
    expect(again.finance.cashCents).toBe(night.finance.cashCents);
  });

  test('FTW-11/FTW-13/FTW-14: observation and leak authorities agree with the structure', () => {
    const state = base();
    const fuel = fuelView(state);
    expect(fuel.fuelTank?.condition).toBe(80);
    expect(fuel.fuelTank?.capacityL).toBe(2_000);
    expect(fuel.fuelTank?.leakLitresPerNight).toBe(tankLeakLossLitres(80));
    const obs = buildObservation(state, { seed: SEED });
    expect(obs.herds[0]?.waterSystem?.condition).toBe(70);
    expect(fuelTankLeakLitres(80)).toBe(tankLeakLossLitres(80));
    expect(fuelTankLeakLitres(39)).toBe(tankLeakLossLitres(39));
  });
});
