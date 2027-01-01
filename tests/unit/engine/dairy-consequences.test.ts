/** Regression tests for the dairy cow and milk consequence audit findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import {
  bulkTankObservation,
  createDairyProductSpill,
  headWeightedTankTempC,
  MILK_SCC_THRESHOLDS,
  MILK_SCREEN_FEE_CENTS,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import { updateLivestock } from '../../../src/farmbench/engine/livestock.ts';
import { dairyPerCow } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  seededIncidentDraw01,
  seedHerdIncidentsFromEvents,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
  MachineState,
} from '../../../src/farmbench/engine/state/types.ts';
import { processValueAddedBatch } from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'dairy-consequences';
const DAIRY_ID = 'H-DCONS';
const PARLOR_ID = 'M-DCONS-PARLOR';
const TANK_ID = 'M-DCONS-TANK';

type Result = {
  readonly code: string;
  readonly data: unknown;
  readonly state: FarmState;
};

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = SEED,
): Result {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed }) as Result;
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: PARLOR_ID,
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 1_000_000,
    fullConditionValueCents: 1_000_000,
    parlorStalls: 24,
    ...overrides,
  };
}

function tank(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: TANK_ID,
    equipmentId: 'bulk_tank',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 2_200_000,
    fullConditionValueCents: 2_200_000,
    availableYearIndex: 0,
    availableDay: 1,
    ...overrides,
  };
}

function dairyHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: DAIRY_ID,
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 50_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 50_000,
    healthPct: 100,
    productUnits: 1_000,
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    tankTempC: 3,
    ...overrides,
  };
}

function farmState(
  herdOverrides: Partial<HerdState> = {},
  options: { readonly extraHerds?: readonly HerdState[] } = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    machinery: {
      machines: [...base.machinery.machines, parlor()],
    },
    livestock: [
      ...base.livestock,
      dairyHerd(herdOverrides),
      ...(options.extraHerds ?? []),
    ],
  };
}

function collectMilk(state: FarmState, herdId = DAIRY_ID): Result {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId,
  });
}

function milkLot(
  state: FarmState,
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id: 'L-DCONS-MILK',
    productId: 'milk',
    quantity: 100,
    unit: 'lb',
    valueCents: 20_000,
    milkFatPct: 3.8,
    milkProteinPct: 3.2,
    scc: 100,
    grade: 'premium',
    netPriceMultiplier: 1,
    origin: {
      herdId: DAIRY_ID,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

describe('H1 — orphaned milk lots keep their herd gate snapshot', () => {
  test('a hold survives culling the last head', () => {
    const collected = collectMilk(farmState());
    expect(collected.code).toBe('OK');
    const held: FarmState = {
      ...collected.state,
      livestock: collected.state.livestock.map((candidate) =>
        candidate.id === DAIRY_ID
          ? { ...candidate, milkHoldUntilTick: 999_999 }
          : candidate,
      ),
    };
    const culled = invoke('cull_livestock', held, {
      herdId: DAIRY_ID,
      headCount: 10,
    });
    expect(culled.code).toBe('OK');
    expect(culled.state.livestock.some((herd) => herd.id === DAIRY_ID)).toBe(
      false,
    );
    const sale = invoke('sell_product', culled.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sale.code).toBe('MILK_HOLD');
  });

  test('an expired hold lets the orphaned lot settle', () => {
    const collected = collectMilk(farmState());
    expect(collected.code).toBe('OK');
    const culled = invoke('cull_livestock', collected.state, {
      herdId: DAIRY_ID,
      headCount: 10,
    });
    expect(culled.code).toBe('OK');
    const sale = invoke('sell_product', culled.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sale.code).toBe('OK');
  });
});

describe('H2 — warm-tank dump share is charged once at settlement', () => {
  test('a 6 C tank settles the collected quantity at 0.6 once', () => {
    const coolState = collectMilk(farmState({ tankTempC: 3 }));
    expect(coolState.code).toBe('OK');
    const warmState = collectMilk(farmState({ tankTempC: 6 }));
    expect(warmState.code).toBe('OK');
    expect(dataOf(warmState)['quantity']).toBe(dataOf(coolState)['quantity']);
    const coolSale = invoke('sell_product', coolState.state, {
      product: 'milk',
      quantity: 1,
    });
    const warmSale = invoke('sell_product', warmState.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(coolSale.code).toBe('OK');
    expect(warmSale.code).toBe('OK');
    expect(dataOf(warmSale)['tankDumpShare']).toBe(0.4);
    const coolRevenue = dataOf(coolSale)['revenueCents'] as number;
    const warmRevenue = dataOf(warmSale)['revenueCents'] as number;
    expect(
      Math.abs(warmRevenue - Math.round(coolRevenue * 0.6)),
    ).toBeLessThanOrEqual(3);
  });

  test('a full warm tank still refuses at 9 C', () => {
    const state = farmState({ tankTempC: 9 });
    const collected = collectMilk(state);
    expect(collected.code).toBe('COOLER_FAILURE');
  });
});

describe('H3 — one published SCC ladder', () => {
  test('600k SCC milk collects instead of dumping', () => {
    const state = farmState({ scc: 600 });
    const collected = collectMilk(state);
    expect(collected.code).toBe('OK');
  });

  test('760k SCC milk is dumped at collect', () => {
    const state = farmState({ scc: 760 });
    const collected = collectMilk(state);
    expect(collected.code).toBe('SCC_DUMPED');
  });

  test('per-cow dairyPerCow default aligns to the published limit', () => {
    const cow = {
      id: 'A-1',
      herdId: DAIRY_ID,
      status: 'active' as const,
      lactationDay: 150,
      scc: 600,
    };
    const at600 = dairyPerCow([cow]);
    expect(at600.cows[0]?.blockReason).toBe('OK');
    const at760 = dairyPerCow([
      { ...cow, scc: MILK_SCC_THRESHOLDS.limit + 10 },
    ]);
    expect(at760.cows[0]?.blockReason).toBe('SCC');
  });
});

describe('H4 — hottest commingled tank, not a head-weighted mean', () => {
  test('a 1-head 12 C herd is not diluted by 39 cool heads', () => {
    const herds = [
      { head: 1, tankTempC: 12 },
      { head: 39, tankTempC: 3 },
    ];
    expect(headWeightedTankTempC(herds)).toBe(12);
    const observation = bulkTankObservation(herds);
    expect(observation.tankTempC).toBe(12);
    expect(observation.coolingOk).toBe(false);
    expect(observation.dumpShare).toBe(1);
  });

  test('a cool herd collection sees a warm sibling tank', () => {
    const warmSibling = dairyHerd({
      id: 'H-WARM',
      head: 1,
      tankTempC: 12,
      productUnits: 0,
    });
    const state = farmState(
      { head: 10, tankTempC: 3 },
      {
        extraHerds: [warmSibling],
      },
    );
    const collected = collectMilk(state, DAIRY_ID);
    expect(collected.code).toBe('COOLER_FAILURE');
  });

  test('two cool herds pass and a 4.1 C tank is a partial dump', () => {
    const cooled = [
      { head: 10, tankTempC: 3 },
      { head: 10, tankTempC: 3 },
    ];
    expect(bulkTankObservation(cooled).coolingOk).toBe(true);
    expect(
      bulkTankObservation([{ head: 10, tankTempC: 4.1 }]).dumpShare,
    ).toBeGreaterThan(0);
  });
});

describe('M1 — spoilage age uses the oldest lot origin', () => {
  test('an old lot is measured from its origin day, not a fresh milking day', () => {
    const base = farmState({ tankTempC: 5, lastMilkDay: 2, lastMilkYear: 0 });
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 2 },
      inventory: [
        ...base.inventory,
        milkLot(base, {
          origin: { herdId: DAIRY_ID, day: 1, yearIndex: 0 },
        }),
      ],
    };
    const sale = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sale.code).toBe('OK');
    expect(dataOf(sale)['milkSpoilageShare'] as number).toBeGreaterThan(0);
  });

  test('a same-day lot at 5 C does not spoil', () => {
    const base = farmState({ tankTempC: 5 });
    const state: FarmState = {
      ...base,
      inventory: [...base.inventory, milkLot(base)],
    };
    const sale = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sale.code).toBe('OK');
    expect(dataOf(sale)['milkSpoilageShare']).toBe(0);
  });
});

describe('M2 — parlor stall capacity binds in herd detail', () => {
  test('a 40-head herd exceeds a 6-stall parlor', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      machinery: {
        machines: [...base.machinery.machines, parlor({ parlorStalls: 6 })],
      },
      livestock: [...base.livestock, dairyHerd({ head: 40 })],
    };
    expect(collectMilk(state).code).toBe('PARLOR_OVER_CAPACITY');
  });

  test('a 6-head herd fits one session', () => {
    const base = buildStartingState(catalog);
    const withSix = {
      ...base,
      machinery: {
        machines: [...base.machinery.machines, parlor({ parlorStalls: 6 })],
      },
      livestock: [...base.livestock, dairyHerd({ head: 6 })],
    } as FarmState;
    const first = collectMilk(withSix);
    expect(first.code).toBe('OK');
    const machine = first.state.machinery.machines.find(
      (candidate) => candidate.machineId === PARLOR_ID,
    );
    // One collect is one milking round and releases the session stamp.
    expect(machine?.parlorSessionCows).toBe(0);
  });
});

describe('M3 — spill quarantine stamps newly collected milk', () => {
  test('a new lot is quarantined until clean_spill posts', () => {
    const spilled = createDairyProductSpill(
      farmState(),
      farmState().clock,
      'SPILL-DCONS',
      50,
    );
    const collected = collectMilk(spilled);
    expect(collected.code).toBe('OK');
    const lot = collected.state.inventory.find(
      (candidate) => candidate.id === dataOf(collected)['lotId'],
    ) as
      | { readonly quarantined?: boolean; readonly productSpill?: unknown }
      | undefined;
    expect(lot?.quarantined).toBe(true);
    expect(lot?.productSpill).toBeDefined();
    const blocked = invoke('sell_product', collected.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(blocked.code).toBe('LOT_QUARANTINED');
    const cleaned = invoke('manage_dairy', collected.state, {
      action: 'clean_spill',
      herdId: DAIRY_ID,
    });
    expect(cleaned.code).toBe('OK');
    const allowed = invoke('sell_product', cleaned.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(allowed.code).toBe('OK');
  });

  test('a clean herd collects an unquarantined lot', () => {
    const collected = collectMilk(farmState());
    const lot = collected.state.inventory.find(
      (candidate) => candidate.id === dataOf(collected)['lotId'],
    ) as { readonly quarantined?: boolean } | undefined;
    expect(lot?.quarantined).not.toBe(true);
  });
});

describe('M4 — processing carries the milk quality multiplier', () => {
  function processedCheese(multiplier: number): FarmState {
    const base = farmState();
    const lot = milkLot(base, {
      id: 'L-CHEESE-RAW',
      quantity: 100,
      netPriceMultiplier: multiplier,
    });
    const state: FarmState = {
      ...base,
      inventory: [...base.inventory, lot],
      extendedSystems: {
        ...base.extendedSystems,
        valueAdded: {
          lines: [{ id: 'VAL-CHEESE-1', kind: 'cheese' }],
          batches: [],
        },
      },
    };
    const result = processValueAddedBatch(
      state,
      'VAL-CHEESE-1',
      'L-CHEESE-RAW',
      state.clock,
    );
    if (!result.ok) throw new Error(`processing failed: ${result.code}`);
    return result.state;
  }

  test('a discounted milk lot produces a discounted finished lot', () => {
    const discounted = processedCheese(0.5);
    const full = processedCheese(1);
    const discountedLot = discounted.inventory.find((lot) =>
      lot.productId.startsWith('processed_'),
    ) as { readonly netPriceMultiplier?: number } | undefined;
    const fullLot = full.inventory.find((lot) =>
      lot.productId.startsWith('processed_'),
    ) as { readonly netPriceMultiplier?: number } | undefined;
    expect(discountedLot?.netPriceMultiplier).toBe(0.5);
    expect(fullLot?.netPriceMultiplier).toBe(1);
    const discountedSale = invoke('sell_product', discounted, {
      product: 'processed_cheese',
      quantity: 1,
    });
    const fullSale = invoke('sell_product', full, {
      product: 'processed_cheese',
      quantity: 1,
    });
    expect(discountedSale.code).toBe('OK');
    expect(fullSale.code).toBe('OK');
    expect(
      (dataOf(discountedSale)['revenueCents'] as number) <
        (dataOf(fullSale)['revenueCents'] as number),
    ).toBe(true);
  });
});

describe('M5 — rising SCC and mastitis emit an alert', () => {
  test('SCC 300 emits a dairy udder alert naming the tool', () => {
    const state = farmState({ scc: 300, mastitis: 1 });
    const observation = buildObservation(state);
    const alert = (
      observation as unknown as {
        alerts?: readonly { id: string; enablingTool?: string }[];
      }
    ).alerts?.find((item) => item.id === `dairy:${DAIRY_ID}:scc_mastitis`);
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_dairy action:treat_mastitis');
  });

  test('a clean herd emits no SCC alert', () => {
    const state = farmState({ scc: 100, mastitis: 0 });
    const observation = buildObservation(state);
    const alert = (
      observation as unknown as { alerts?: readonly { id: string }[] }
    ).alerts?.find((item) => item.id === `dairy:${DAIRY_ID}:scc_mastitis`);
    expect(alert).toBeUndefined();
  });
});

describe('M6 — feed-to-milk production sufficiency is live', () => {
  test('a feed shortfall scales product units and a full ration preserves them', () => {
    const herd = dairyHerd({ head: 10, feedReserveKg: 1_000 });
    const short = updateLivestock(herd, {
      feedKgPerHead: 22,
      waterLPerHead: 80,
      productUnitsPerHead: 25,
      feedSufficiency: 0.5,
      waterSufficiency: 1,
      mortalityRate: 0,
    });
    const full = updateLivestock(herd, {
      feedKgPerHead: 22,
      waterLPerHead: 80,
      productUnitsPerHead: 25,
      feedSufficiency: 1,
      waterSufficiency: 1,
      mortalityRate: 0,
    });
    expect(short.productUnits).toBeGreaterThan(0);
    expect(short.productUnits).toBeLessThan(full.productUnits);
    expect(full.productUnits - herd.productUnits).toBe(250);
  });
});

describe('M7 — fire incident carries structure, head and milk consequences', () => {
  test('a dairy fire injures head, damages gear and quarantines milk', () => {
    const base = farmState({ tankMachineId: TANK_ID });
    const state: FarmState = {
      ...base,
      machinery: {
        machines: [...base.machinery.machines, tank()],
      },
      events: [
        {
          id: 'EV-FIRE-DCONS',
          eventId: 'fire',
          name: 'fire',
          day: base.clock.day,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 100,
          severity: 'high' as const,
          affectedSystems: [],
        },
      ],
    };
    const clock = { ...state.clock, phase: 'night' as const };
    let seed = 'fire-consequence';
    for (let index = 0; index < 200; index += 1) {
      const candidate = `fire-consequence-${index}`;
      if (
        seededIncidentDraw01(candidate, DAIRY_ID, clock.yearIndex, clock.day) <
        0.4
      ) {
        seed = candidate;
        break;
      }
    }
    const seeded = seedHerdIncidentsFromEvents(
      { ...state, clock },
      clock,
      seed,
    );
    const herd = seeded.livestock.find(
      (candidate) => candidate.id === DAIRY_ID,
    );
    expect(herd?.incident?.kind).toBe('fire');
    expect((herd?.head ?? 0) < 10).toBe(true);
    const damaged = seeded.machinery.machines.filter(
      (machine) =>
        machine.machineId === PARLOR_ID || machine.machineId === TANK_ID,
    );
    expect(damaged.some((machine) => machine.outOfService === true)).toBe(true);
  });
});

describe('L1 — milk_screen is a paid lab service', () => {
  test('a screen posts one fee and a repeat in the same phase is refused', () => {
    const state = farmState({ antibioticScreenPositive: false });
    const ledgerBefore = state.ledger.postings.length;
    const first = invoke('manage_livestock', state, {
      action: 'milk_screen',
      herdId: DAIRY_ID,
    });
    expect(first.code).toBe('OK');
    expect(dataOf(first)['costCents']).toBe(MILK_SCREEN_FEE_CENTS);
    expect(first.state.ledger.postings.length).toBe(ledgerBefore + 1);
    const repeat = invoke('manage_livestock', first.state, {
      action: 'milk_screen',
      herdId: DAIRY_ID,
    });
    expect(repeat.code).toBe('PRECONDITION_FAILED');
  });

  test('a caller negative cannot clear a persisted positive', () => {
    const state = farmState({ antibioticScreenPositive: true });
    const result = invoke('manage_livestock', state, {
      action: 'milk_screen',
      herdId: DAIRY_ID,
      result: 'negative',
    });
    expect(result.code).toBe('ANTIBIOTIC_SCREEN_POSITIVE');
    expect(dataOf(result)['ignoredArgs']).toEqual(['result']);
  });

  test('a paid re-screen clears the flag, charges once, and opens collect', () => {
    const state = farmState({ antibioticScreenPositive: true });
    let clearSeed = SEED;
    for (let index = 0; index < 500; index += 1) {
      const candidate = `screen-clear-${index}`;
      const draw = uniform(
        candidate,
        'livestock',
        state.clock.day,
        rngPhaseCoordinate(
          state.clock.yearIndex,
          state.clock.phase,
          'milk_screen',
          DAIRY_ID,
        ),
        0,
      );
      if (draw >= 0.5) {
        clearSeed = candidate;
        break;
      }
    }
    const ledgerBefore = state.ledger.postings.length;
    const screened = invoke(
      'manage_livestock',
      state,
      { action: 'milk_screen', herdId: DAIRY_ID },
      clearSeed,
    );
    expect(screened.code).toBe('OK');
    expect(dataOf(screened)['antibioticScreenPositive']).toBe(false);
    expect(screened.state.ledger.postings.length).toBe(ledgerBefore + 1);
    expect(collectMilk(screened.state).code).toBe('OK');
  });
});

describe('L2 — get_dairy_status is readable in every phase', () => {
  test('the standalone read tool is phase-agnostic and reports dumpShare', () => {
    const tool = findTool('get_dairy_status');
    expect(tool?.phase).toBe('*');
    const state = farmState({ tankTempC: 6 });
    const night: FarmState = {
      ...state,
      clock: { ...state.clock, phase: 'night' },
    };
    const result = invoke('get_dairy_status', night, { herdId: DAIRY_ID });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['dumpShare']).toBe(0.4);
    expect(findTool('manage_dairy')?.phase).toBe('M/A/E');
  });
});
