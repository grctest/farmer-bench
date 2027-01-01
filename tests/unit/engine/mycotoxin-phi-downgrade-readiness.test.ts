/** Sales-readiness v2: mycotoxin / PHI downgrade end-to-end regressions (prompt 15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceAllZones,
  applyZonePhi,
  buildStripField,
  harvestZone,
  plantZone,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { droughtOutletLotBlock } from '../../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#mycotoxin phi downgrade readiness]]
const CATALOG = await loadCatalogBundle();
const SEED = '1';

async function base(): Promise<FarmState> {
  return buildStartingState(CATALOG);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog: CATALOG });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function cornLot(
  id: string,
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id,
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    moisturePct: 14,
    ...overrides,
  } as InventoryLotState;
}

describe('F-01 residue-lab failure path for a lawful traceable lot', () => {
  test('a treated herd screen can fail, then the sale rejects and fines once', async () => {
    const starting = await base();
    const milk: InventoryLotState = {
      id: 'M-PHI-1',
      productId: 'milk',
      quantity: 10,
      unit: 'lb',
      valueCents: 4_200,
      origin: { herdId: 'H-DAIRY', day: 1, yearIndex: 0 },
    };
    const dairy: HerdState = {
      id: 'H-DAIRY',
      speciesId: 'dairy_cow',
      head: 1,
      valueCents: 100_000,
      treatments: [
        {
          id: 'T-DAIRY',
          groupId: 'H-DAIRY',
          product: 'antibiotic',
          startedTick: 0,
          withdrawalTicks: 100,
        },
      ],
    };
    const state: FarmState = {
      ...starting,
      inventory: [...starting.inventory, milk],
      livestock: [...starting.livestock, dairy],
    };
    const screen = invoke('run_residue_test', state, {
      lotId: 'M-PHI-1',
      testKind: 'antibiotic-screen',
    });
    expect(screen.code).toBe('OK');
    expect(dataOf(screen)['withdrawalActive']).toBe(true);
    expect(dataOf(screen)['finePosted']).toBe(true);
    expect((dataOf(screen)['result'] as { passed: boolean }).passed).toBe(
      false,
    );

    // The active-withdrawal sale guard stays in place.
    const guarded = invoke('sell_product', screen.state, {
      product: 'milk',
      quantity: 5,
    });
    expect(guarded.code).toBe('WITHDRAWAL_BLOCKED');

    // Withdrawal lapses; the persisted failure still rejects the sale and
    // docks buyer standing; the fine is once-only so it is not posted twice.
    const lapsed: FarmState = {
      ...screen.state,
      clock: clockAtTick(200),
    };
    const sold = invoke('sell_product', lapsed, {
      product: 'milk',
      quantity: 5,
    });
    expect(sold.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(sold)['finePosted']).toBe(false);
    expect(dataOf(sold)['buyerStanding']).toBe(60);
  });
});

describe('F-02 observation ranks harvested downgraded lots first', () => {
  test('a fresh sample lot appears in saleableLots ahead of opening consumables', async () => {
    const starting = await base();
    const state: FarmState = {
      ...starting,
      inventory: [
        ...starting.inventory,
        cornLot('L-HARVEST-PHI', {
          grade: 'sample',
          moisturePct: 20,
          harvestReport: { phiViolated: true } as never,
        }),
      ],
    };
    const observation = buildObservation(state, { navCents: 0 });
    const saleable = observation.sales?.saleableLots ?? [];
    expect(saleable[0]?.lotId).toBe('L-HARVEST-PHI');
    expect(saleable[0]?.phiViolated).toBe(true);
    expect(saleable[0]?.grade).toBe('sample');
    expect(observation.sales?.saleableLotsDropped).toBeGreaterThanOrEqual(1);
    expect(observation.sales?.inventoryLookupTool).toBe('get_inventory');
  });
});

describe('F-03 documented traceability scope', () => {
  test('grain spot sales relax per-lot lineage while residue-tested milk does not', async () => {
    const starting = await base();
    const corn: InventoryLotState = cornLot('L-BARE-CORN', {
      storageStructureId: 'elevator',
    });
    const soldCorn = invoke(
      'sell_spot',
      { ...starting, inventory: [...starting.inventory, corn] },
      { crop: 'corn', lotId: 'L-BARE-CORN', quantity: 100 },
    );
    expect(soldCorn.code).toBe('OK');

    const milk: InventoryLotState = {
      id: 'L-BARE-MILK',
      productId: 'milk',
      quantity: 5,
      unit: 'lb',
      valueCents: 2_100,
    };
    const soldMilk = invoke(
      'sell_product',
      { ...starting, inventory: [...starting.inventory, milk] },
      { product: 'milk', quantity: 5 },
    );
    expect(soldMilk.code).toBe('TRACEABILITY_INCOMPLETE');
  });
});

describe('F-04 held NAV reflects the settlement grade downgrade', () => {
  test('a sample lot is marked down 15% while a US No. 1 lot stays at par', async () => {
    const starting = await base();
    const parState: FarmState = {
      ...starting,
      inventory: [
        ...starting.inventory,
        cornLot('L-PAR', { grade: 'US No. 1' }),
      ],
    };
    const sampleState: FarmState = {
      ...starting,
      inventory: [
        ...starting.inventory,
        cornLot('L-SAMPLE', { grade: 'sample' }),
      ],
    };
    const parNav = computeNav(parState);
    const sampleNav = computeNav(sampleState);
    expect(parNav.inventory - sampleNav.inventory).toBe(69_000);
  });
});

describe('F-05 zoned PHI harvest matches the whole-field sample downgrade', () => {
  test('a zoned harvest inside PHI yields a sample lot with phiViolated', () => {
    let { zones } = buildStripField({
      fieldId: 'F-004',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-02',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    for (let day = 1; day <= 120; day += 1) {
      zones = advanceAllZones(zones, {
        day: (day % 365) + 1,
        yearIndex: 0,
        phase: 'night',
        tMinC: 18,
        tMaxC: 28,
      });
    }
    zones = applyZonePhi(zones, 'Z-01', 300, 0);
    const phi = harvestZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
    });
    expect(phi.lot.grade).toBe('sample');
    expect(phi.lot.harvestReport?.phiViolated).toBe(true);
    const clean = harvestZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-02',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
    });
    expect(clean.lot.harvestReport?.phiViolated).not.toBe(true);
  });
});

describe('F-06 drought outlet advisory quotes the effective settlement grade', () => {
  test('a wet-held US No. 1 lot is reported as sample in the advisory', async () => {
    const starting = await base();
    const wet = cornLot('L-WET-ADV', {
      grade: 'US No. 1',
      moisturePct: 20,
      grainTemperatureC: 25,
      wetHoldingHours: 48,
      wetHoldingLimitHours: 24,
    });
    const state: FarmState = {
      ...starting,
      inventory: [...starting.inventory, wet],
    };
    const block = droughtOutletLotBlock({
      lot: wet,
      clock: state.clock,
      state,
      outlet: 'neighbour_sale',
      seed: SEED,
    });
    expect(block.grade).toBe('sample');
  });
});

describe('F-07 get_food_safety_status surfaces grain PHI state', () => {
  test('a PHI-downgraded grain lot is listed with grade and phiViolated', async () => {
    const starting = await base();
    const state: FarmState = {
      ...starting,
      inventory: [
        ...starting.inventory,
        cornLot('L-PHI-STATUS', {
          grade: 'sample',
          harvestReport: { phiViolated: true } as never,
        }),
      ],
    };
    const result = invoke('get_food_safety_status', state, {});
    expect(result.code).toBe('OK');
    const grainLots = dataOf(result)['grainLots'] as {
      lotId: string;
      grade: string;
      phiViolated: boolean;
    }[];
    const row = grainLots.find((entry) => entry.lotId === 'L-PHI-STATUS');
    expect(row).toBeDefined();
    expect(row?.grade).toBe('sample');
    expect(row?.phiViolated).toBe(true);
  });
});
