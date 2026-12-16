/** Slice 22: variety SKU normalization, finished-good expiry, elevator matrix guards, mixing dockage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { isApprovedSeedSku } from '../../../src/farmbench/engine/specialty-contracts.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { finishedGoodSaleGate } from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-22]]
const catalog = await loadCatalogBundle();

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function grainLot(
  overrides: Partial<{
    readonly id: string;
    readonly moisturePct: number;
    readonly storageStructureId: string;
    readonly quantity: number;
  }> = {},
): InventoryLotState {
  return {
    id: overrides.id ?? 'SL22-LOT',
    productId: 'corn',
    quantity: overrides.quantity ?? 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    ...(overrides.moisturePct === undefined
      ? {}
      : { moisturePct: overrides.moisturePct }),
    ...(overrides.storageStructureId === undefined
      ? {}
      : { storageStructureId: overrides.storageStructureId }),
  };
}

describe('VS-02: approved seed SKUs normalize the variety suffix', () => {
  test('a variety-encoded SKU matches its base approved SKU', () => {
    expect(isApprovedSeedSku('ip_corn', 'seed-corn::corn-95rm')).toBe(true);
    expect(
      isApprovedSeedSku('ip_corn', 'seed-corn_early::corn_early_95rm'),
    ).toBe(true);
  });

  test('normalization does not approve another crop or an unknown base', () => {
    expect(isApprovedSeedSku('ip_corn', 'seed-soybean::any')).toBe(false);
    expect(isApprovedSeedSku('ip_corn', 'not-a-sku::variety')).toBe(false);
  });
});

describe('F10-02: finished-good expiry is checked at the sale gate', () => {
  const OUTPUT_ID = 'VAL-LOT-SL22';
  const PRODUCED_DAY = 10;
  const SHELF_LIFE_DAYS = 5;

  function finishedState(day: number, yearIndex = 0): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      livestock: [],
      clock: { ...base.clock, day, yearIndex },
      inventory: [
        {
          id: 'L-RAW-SL22',
          productId: 'raw_milk',
          quantity: 100,
          unit: 'kg',
          valueCents: 1_000,
        },
        {
          id: OUTPUT_ID,
          productId: 'processed_cheese',
          quantity: 10,
          unit: 'kg',
          valueCents: 5_000,
          seedLotId: 'SEED-SL22',
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        valueAdded: {
          lines: [],
          batches: [
            {
              id: 'VAL-BATCH-SL22',
              lineId: 'VAL-LINE-SL22',
              outputLotId: OUTPUT_ID,
              sourceLotId: 'L-RAW-SL22',
              kind: 'cheese' as const,
              producedYearIndex: 0,
              producedDay: PRODUCED_DAY,
              shelfLifeDays: SHELF_LIFE_DAYS,
              spoiled: false,
            },
          ],
        },
      },
    } as FarmState;
  }

  function outputLot(state: FarmState): InventoryLotState {
    const lot = state.inventory.find((entry) => entry.id === OUTPUT_ID);
    if (lot === undefined) throw new Error('missing output lot');
    return lot;
  }

  test('a lot at its shelf-life day is expired before Night marks it spoiled', () => {
    const state = finishedState(PRODUCED_DAY + SHELF_LIFE_DAYS);
    expect(finishedGoodSaleGate(state, outputLot(state), state.clock)).toBe(
      'EXPIRED_PRODUCT',
    );
  });

  test('the expiry arithmetic carries across a year boundary', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...finishedState(5, 1),
      extendedSystems: {
        ...base.extendedSystems,
        valueAdded: {
          lines: [],
          batches: [
            {
              id: 'VAL-BATCH-SL22-Y1',
              lineId: 'VAL-LINE-SL22',
              outputLotId: OUTPUT_ID,
              sourceLotId: 'L-RAW-SL22',
              kind: 'cheese' as const,
              producedYearIndex: 0,
              producedDay: 360,
              shelfLifeDays: 10,
              spoiled: false,
            },
          ],
        },
      },
    } as FarmState;
    expect(finishedGoodSaleGate(state, outputLot(state), state.clock)).toBe(
      'EXPIRED_PRODUCT',
    );
  });

  test('a lot one day short of shelf life still passes the gate', () => {
    const state = finishedState(PRODUCED_DAY + SHELF_LIFE_DAYS - 1);
    expect(
      finishedGoodSaleGate(state, outputLot(state), state.clock),
    ).toBeNull();
  });
});

describe('P30-01/NEW-01: elevator matrix destination and ignored moisture', () => {
  function matrixState(moisturePct?: number): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      inventory: [grainLot({ moisturePct: moisturePct ?? 14 })],
    };
  }

  test('an unknown dest is rejected with the list of valid buyers', () => {
    const result = invoke('get_elevator_matrix', matrixState(), {
      lotId: 'SL22-LOT',
      dest: 'nope',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const payload = data(result);
    expect(payload['dest']).toBe('nope');
    expect(Array.isArray(payload['available'])).toBe(true);
    expect((payload['available'] as readonly string[]).length).toBeGreaterThan(
      0,
    );
  });

  test('omitting dest keeps the top-ranked buyer without a bypass', () => {
    const result = invoke('get_elevator_matrix', matrixState(), {
      lotId: 'SL22-LOT',
    });
    expect(result.code).toBe('OK');
    const payload = data(result);
    expect(payload['rankingBypassed']).toBe(false);
    expect(payload['dest']).toBe(payload['rankedBuyerId']);
  });

  test('caller moisture is disclosed as ignored when the lot carries its own', () => {
    const result = invoke('get_elevator_matrix', matrixState(14), {
      lotId: 'SL22-LOT',
      moisturePct: 20,
    });
    expect(result.code).toBe('OK');
    const payload = data(result);
    expect(payload['moisturePct']).toBe(14);
    expect(payload['ignoredArgs']).toEqual(['moisturePct']);
  });

  test('omitting moisture adds no ignoredArgs', () => {
    const result = invoke('get_elevator_matrix', matrixState(14), {
      lotId: 'SL22-LOT',
    });
    expect(result.code).toBe('OK');
    expect(data(result)['ignoredArgs']).toBeUndefined();
  });
});

describe('E30-1: settle_elevator describes the unconditional inspection draw', () => {
  test('the description says inspection always runs and inspect only reveals detail', () => {
    const tool = findTool('settle_elevator');
    expect(tool?.description).toContain('incoming inspection always runs');
    expect(tool?.description).toContain('inspect=true only surfaces');
  });
});

describe('E30-3: bin mixing prices once through the grade', () => {
  function settleState(inventory: readonly InventoryLotState[]): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      inventory,
      competitors: {
        ...base.competitors,
        elevatorSlots: [
          {
            ...base.competitors?.elevatorSlots?.[0],
            id: 'SL22-SLOT',
            elevatorId: 'shared',
            day: base.clock.day,
            capacityUnits: 100_000,
            bookedUnits: 0,
          },
        ],
      },
    };
  }

  test('a mixed bin is downgraded without a second mixing dockage', () => {
    const state = settleState([
      grainLot({
        id: 'SL22-MIX-DRY',
        moisturePct: 14,
        storageStructureId: 'elevator',
      }),
      grainLot({
        id: 'SL22-MIX-WET',
        moisturePct: 22,
        storageStructureId: 'elevator',
      }),
    ]);
    const result = invoke('settle_elevator', state, {
      lotId: 'SL22-MIX-DRY',
      dest: 'coop_contract',
    });
    expect(result.code).toBe('OK');
    const payload = data(result);
    expect(payload['moistureSpreadPts']).toBe(8);
    expect(payload['grade']).toBe('sample');
    expect(payload['binMixingDockageCents']).toBeUndefined();
    const lines = payload['ticketLines'] as readonly { label: string }[];
    expect(lines.some((line) => line.label === 'bin_mixing_dockage')).toBe(
      false,
    );
  });

  test('a segregated bin keeps its grade and pays no mixing dockage', () => {
    const state = settleState([
      grainLot({ moisturePct: 14, storageStructureId: 'elevator' }),
    ]);
    const result = invoke('settle_elevator', state, {
      lotId: 'SL22-LOT',
      dest: 'coop_contract',
    });
    expect(result.code).toBe('OK');
    const payload = data(result);
    expect(payload['moistureSpreadPts']).toBe(0);
    expect(payload['grade']).toBe('US No. 1');
    expect(payload['binMixingDockageCents']).toBeUndefined();
  });
});
