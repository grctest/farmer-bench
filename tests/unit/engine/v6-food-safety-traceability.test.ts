/** Regressions for the food-safety and traceability farmer audit (H-37-1, F-02..F-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { validateRegisteredToolReference } from '../../../src/farmbench/engine/enabling-tool-integrity.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { finishedGoodSaleGate } from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const CATALOG = await loadCatalogBundle();
const SEED = 'v6-food-safety-traceability';

const PARLOR = {
  machineId: 'M-PARLOR',
  equipmentId: 'milking_parlor',
  condition: 100,
  engineHours: null,
  resaleValueCents: 0,
  parlorStalls: 24,
};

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

function base(): FarmState {
  return buildStartingState(CATALOG);
}

function dairyHerd(id: string, overrides: Partial<HerdState> = {}): HerdState {
  return {
    id,
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 220,
    manureKg: 0,
    lactationDay: 150,
    scc: 150,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function withDairy(state: FarmState, herds: readonly HerdState[]): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, PARLOR],
    },
    livestock: [
      ...state.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
      ...herds,
    ],
  };
}

function lot(
  id: string,
  productId: string,
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id,
    productId,
    quantity: 10,
    unit: 'lb',
    valueCents: 4_200,
    ...overrides,
  };
}

function withdrawHerds(
  state: FarmState,
  herdIds: readonly string[],
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herdIds.includes(herd.id)
        ? {
            ...herd,
            treatments: [
              ...(herd.treatments ?? []),
              {
                id: `T-${herd.id}`,
                groupId: herd.id,
                product: 'antibiotic',
                startedTick: state.clock.ticks,
                withdrawalTicks: 120,
              },
            ],
          }
        : herd,
    ),
  };
}

describe('H-37-1 finished-good gate resolves lineage from the source lot', () => {
  test('positive: a post-processing treatment blocks the finished good and its sale', () => {
    let state = withDairy(base(), [dairyHerd('H-D01')]);
    const built = invoke('build_processing_line', state, { kind: 'cheese' });
    expect(built.code).toBe('OK');
    state = built.state;
    const lineId = String(dataOf(built)['id']);
    const collected = invoke('manage_livestock', state, {
      action: 'collect',
      herdId: 'H-D01',
      product: 'milk',
      unit: 'lb',
    });
    expect(collected.code).toBe('OK');
    state = collected.state;
    const rawLotId = String(dataOf(collected)['lotId']);
    const processed = invoke('process_value_added_batch', state, {
      lineId,
      lotId: rawLotId,
    });
    expect(processed.code).toBe('OK');
    state = processed.state;
    const processedLot = state.inventory.find((candidate) =>
      candidate.productId.startsWith('processed_'),
    );
    expect(processedLot).toBeDefined();
    if (processedLot === undefined) return;
    expect(processedLot.sourceHerdId).toBe('H-D01');
    const treated = invoke('manage_livestock', state, {
      action: 'treat',
      herdId: 'H-D01',
      product: 'antibiotic',
      withdrawalTicks: 120,
    });
    expect(treated.code).toBe('OK');
    state = treated.state;
    expect(finishedGoodSaleGate(state, processedLot, state.clock)).toBe(
      'WITHDRAWAL_ACTIVE',
    );
    const sale = invoke('sell_product', state, {
      product: processedLot.productId,
      quantity: 0.1,
    });
    expect(sale.code).toBe('WITHDRAWAL_ACTIVE');
  });

  test('negative: an unrelated herd treatment does not block, and untraceable goods stay incomplete', () => {
    let state = withDairy(base(), [
      dairyHerd('H-A', { productUnits: 220 }),
      dairyHerd('H-B', { productUnits: 0 }),
    ]);
    const built = invoke('build_processing_line', state, { kind: 'cheese' });
    state = built.state;
    const lineId = String(dataOf(built)['id']);
    const collected = invoke('manage_livestock', state, {
      action: 'collect',
      herdId: 'H-A',
      product: 'milk',
      unit: 'lb',
    });
    state = collected.state;
    const processed = invoke('process_value_added_batch', state, {
      lineId,
      lotId: String(dataOf(collected)['lotId']),
    });
    state = processed.state;
    const processedLot = state.inventory.find((candidate) =>
      candidate.productId.startsWith('processed_'),
    );
    if (processedLot === undefined) throw new Error('no processed lot');
    const treated = invoke('manage_livestock', state, {
      action: 'treat',
      herdId: 'H-B',
      product: 'antibiotic',
      withdrawalTicks: 120,
    });
    state = treated.state;
    expect(finishedGoodSaleGate(state, processedLot, state.clock)).toBeNull();
    const untraceable = lot('VAL-UNTRACEABLE', 'processed_cheese', {
      unit: 'kg',
      processedFromLotId: 'MISSING-SOURCE',
    });
    const untraceableState: FarmState = {
      ...state,
      inventory: [...state.inventory, untraceable],
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          ...state.extendedSystems?.valueAdded,
          lines: state.extendedSystems?.valueAdded?.lines ?? [],
          batches: [
            ...(state.extendedSystems?.valueAdded?.batches ?? []),
            {
              id: 'VAL-BATCH-NO-LINEAGE',
              lineId,
              outputLotId: untraceable.id,
              kind: 'cheese',
              producedYearIndex: state.clock.yearIndex,
              producedDay: state.clock.day,
              shelfLifeDays: 60,
              spoiled: false,
            },
          ],
        },
      },
    };
    expect(
      finishedGoodSaleGate(untraceableState, untraceable, state.clock),
    ).toBe('TRACEABILITY_INCOMPLETE');
  });
});

describe('F-02 get_food_safety_status lot saleBlock matches the sale gate', () => {
  test('positive: a treated source herd surfaces WITHDRAWAL_ACTIVE on the lot row', () => {
    let state = withDairy(base(), [dairyHerd('H-T'), dairyHerd('H-C')]);
    const milk = lot('L-TREATED', 'milk', {
      origin: { herdId: 'H-T', day: 1, yearIndex: 0 },
      sourceHerdId: 'H-T',
    });
    state = withdrawHerds({ ...state, inventory: [...state.inventory, milk] }, [
      'H-T',
    ]);
    const status = invoke('get_food_safety_status', state, {});
    expect(status.code).toBe('OK');
    const lots = dataOf(status)['lots'] as Record<string, unknown>[];
    const row = lots.find((entry) => entry['lotId'] === 'L-TREATED');
    expect(row?.['saleBlock']).toBe('WITHDRAWAL_ACTIVE');
    expect(row?.['enablingTool']).toBe('get_food_safety_status');
  });

  test('negative: a clean lot with an unrelated treated herd reports no block', () => {
    let state = withDairy(base(), [dairyHerd('H-T'), dairyHerd('H-C')]);
    const clean = lot('L-CLEAN', 'milk', {
      origin: { herdId: 'H-C', day: 1, yearIndex: 0 },
      sourceHerdId: 'H-C',
    });
    const untraceable = lot('L-BARE', 'eggs', { unit: 'dozen' });
    state = withdrawHerds(
      { ...state, inventory: [...state.inventory, clean, untraceable] },
      ['H-T'],
    );
    const status = invoke('get_food_safety_status', state, {});
    const lots = dataOf(status)['lots'] as Record<string, unknown>[];
    expect(
      lots.find((entry) => entry['lotId'] === 'L-CLEAN')?.['saleBlock'],
    ).toBeNull();
    expect(
      lots.find((entry) => entry['lotId'] === 'L-BARE')?.['saleBlock'],
    ).toBe('TRACEABILITY_INCOMPLETE');
  });
});

describe('F-04 unlisted treatment product cannot carry a zero withdrawal', () => {
  test('positive: an unlisted product with withdrawalTicks 0 records a floor and blocks sale', () => {
    const aged: FarmState = {
      ...base(),
      livestock: base().livestock.map((entry) =>
        entry.id === 'H-001' ? { ...entry, productUnits: 24 } : entry,
      ),
    };
    const collected = invoke('manage_livestock', aged, {
      action: 'collect',
      herdId: 'H-001',
      product: 'eggs',
    });
    expect(collected.code).toBe('OK');
    const treated = invoke('manage_livestock', collected.state, {
      action: 'treat',
      herdId: 'H-001',
      product: 'mystery-drug',
      withdrawalTicks: 0,
    });
    expect(treated.code).toBe('OK');
    const recorded = Number(dataOf(treated)['withdrawalTicks']);
    expect(recorded).toBeGreaterThanOrEqual(48);
    const herd = treated.state.livestock.find((entry) => entry.id === 'H-001');
    expect(herd?.treatments?.[0]?.withdrawalTicks ?? 0).toBeGreaterThanOrEqual(
      48,
    );
    const sale = invoke('sell_product', treated.state, {
      product: 'eggs',
      quantity: 1,
    });
    expect(['WITHDRAWAL_ACTIVE', 'WITHDRAWAL_BLOCKED']).toContain(sale.code);
  });

  test('negative: a listed product below the label minimum is rejected without mutation', () => {
    const baseState = base();
    const result = invoke('manage_livestock', baseState, {
      action: 'treat',
      herdId: 'H-001',
      product: 'antibiotic',
      withdrawalTicks: 10,
    });
    expect(result.code).toBe('WITHDRAWAL_TOO_SHORT');
    const herd = result.state.livestock.find((entry) => entry.id === 'H-001');
    expect(herd?.treatments ?? []).toHaveLength(0);
  });
});

describe('F-05 treatment ids stay unique on the same herd and tick', () => {
  test('positive: two treatments in one tick keep distinct ids and precision rows', () => {
    const first = invoke('manage_livestock', base(), {
      action: 'treat',
      herdId: 'H-001',
      product: 'antibiotic',
      withdrawalTicks: 60,
    });
    expect(first.code).toBe('OK');
    const second = invoke('manage_livestock', first.state, {
      action: 'treat',
      herdId: 'H-001',
      product: 'medicated-feed-antibiotic',
      withdrawalTicks: 60,
    });
    expect(second.code).toBe('OK');
    expect(dataOf(second)['treatmentId']).not.toBe(
      dataOf(first)['treatmentId'],
    );
    const herd = second.state.livestock.find((entry) => entry.id === 'H-001');
    const ids = new Set((herd?.treatments ?? []).map((entry) => entry.id));
    expect(ids.size).toBe(2);
    expect((herd?.treatmentPrecision ?? []).length).toBe(2);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('negative: duplicate treatment ids are rejected by the state invariants', () => {
    const state = base();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no herd');
    const duplicate = {
      id: 'TRT-DUP',
      groupId: herd.id,
      product: 'antibiotic',
      startedTick: state.clock.ticks,
      withdrawalTicks: 48,
    };
    const bad: FarmState = {
      ...state,
      livestock: [
        {
          ...herd,
          treatments: [duplicate, { ...duplicate }],
        },
        ...state.livestock.slice(1),
      ],
    };
    expect(() => assertStateInvariants(bad)).toThrow(/treatment/);
  });
});

describe('F-06 get_residue_status evaluates withdrawal per lot', () => {
  test('positive: a clean lot stays at zero risk beside a treated lot', () => {
    let state = withDairy(base(), [dairyHerd('H-T'), dairyHerd('H-C')]);
    state = withdrawHerds(
      {
        ...state,
        inventory: [
          ...state.inventory,
          lot('L-TREATED', 'milk', {
            origin: { herdId: 'H-T', day: 1, yearIndex: 0 },
            sourceHerdId: 'H-T',
          }),
          lot('L-CLEAN', 'milk', {
            origin: { herdId: 'H-C', day: 1, yearIndex: 0 },
            sourceHerdId: 'H-C',
          }),
        ],
      },
      ['H-T'],
    );
    const preview = invoke('get_residue_status', state, { productId: 'milk' });
    expect(preview.code).toBe('OK');
    const rows = dataOf(preview)['results'] as {
      lotId: string;
      result: { riskPct: number };
    }[];
    expect(rows.find((row) => row.lotId === 'L-CLEAN')?.result.riskPct).toBe(0);
    expect(rows.find((row) => row.lotId === 'L-TREATED')?.result.riskPct).toBe(
      65,
    );
    expect(dataOf(preview)['failedLotIds']).toEqual(['L-TREATED']);
  });

  test('negative: a single withdrawn lot fails the preview with the published fine', () => {
    let state = withDairy(base(), [dairyHerd('H-T')]);
    state = withdrawHerds(
      {
        ...state,
        inventory: [
          ...state.inventory,
          lot('L-ONLY', 'milk', {
            origin: { herdId: 'H-T', day: 1, yearIndex: 0 },
            sourceHerdId: 'H-T',
          }),
        ],
      },
      ['H-T'],
    );
    const preview = invoke('get_residue_status', state, { productId: 'milk' });
    expect(dataOf(preview)['failedLotIds']).toEqual(['L-ONLY']);
    expect(dataOf(preview)['fineCents']).toBe(30_000);
  });
});

describe('F-07 clean-herd milk is not blocked by a sibling herd withdrawal', () => {
  test('positive: milk from the clean herd still sells while a sibling herd is treated', () => {
    let state = withDairy(base(), [dairyHerd('H-T'), dairyHerd('H-C')]);
    state = withdrawHerds(
      {
        ...state,
        inventory: [
          ...state.inventory,
          lot('L-CLEAN-MILK', 'milk', {
            origin: { herdId: 'H-C', day: 1, yearIndex: 0 },
            sourceHerdId: 'H-C',
          }),
        ],
      },
      ['H-T'],
    );
    const sale = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sale.code).toBe('OK');
  });

  test('negative: milk from the withdrawn herd is still refused', () => {
    let state = withDairy(base(), [dairyHerd('H-T')]);
    state = withdrawHerds(
      {
        ...state,
        inventory: [
          ...state.inventory,
          lot('L-TREATED-MILK', 'milk', {
            origin: { herdId: 'H-T', day: 1, yearIndex: 0 },
            sourceHerdId: 'H-T',
          }),
        ],
      },
      ['H-T'],
    );
    const sale = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(['WITHDRAWAL_BLOCKED', 'WITHDRAWAL_ACTIVE']).toContain(sale.code);
  });
});

describe('F-08 food-safety status rows carry resolvable enabling tools', () => {
  test('positive: every hint resolves against the live registry', () => {
    let state = withDairy(base(), [dairyHerd('H-T'), dairyHerd('H-C')]);
    state = withdrawHerds(
      {
        ...state,
        inventory: [
          ...state.inventory,
          lot('L-TREATED', 'milk', {
            origin: { herdId: 'H-T', day: 1, yearIndex: 0 },
            sourceHerdId: 'H-T',
          }),
          lot('L-BARE', 'eggs', { unit: 'dozen' }),
          lot('L-GRAIN', 'corn', { unit: 'bu', quantity: 10 }),
        ],
      },
      ['H-T'],
    );
    const status = invoke('get_food_safety_status', state, {});
    expect(status.code).toBe('OK');
    const payload = dataOf(status);
    const hints: string[] = [];
    for (const row of payload['herds'] as Record<string, unknown>[]) {
      if (typeof row['enablingTool'] === 'string') {
        hints.push(row['enablingTool']);
      }
    }
    for (const key of ['lots', 'grainLots']) {
      for (const row of payload[key] as Record<string, unknown>[]) {
        if (typeof row['enablingTool'] === 'string') {
          hints.push(row['enablingTool']);
        }
      }
    }
    const apiary = payload['apiary'] as Record<string, unknown>;
    if (typeof apiary['enablingTool'] === 'string') {
      hints.push(apiary['enablingTool']);
    }
    expect(hints.length).toBeGreaterThan(0);
    for (const hint of hints) {
      expect(validateRegisteredToolReference(hint).ok).toBe(true);
    }
  });
});
