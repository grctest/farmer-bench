/** Sales-readiness v2: grain grade haircut, observation and settlement parity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  GRADE_DISCOUNTS,
  gradeDiscountFromPriceCents,
  qualityAdjustedPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { logisticsToolEntries } from '../../../src/farmbench/tools/registry/logistics.ts';
import { sellSpotToolEntries } from '../../../src/farmbench/tools/registry/markets-tool-sell-spot.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

// @lat: [[unit-engine#Engine unit tests#sales grade haircut readiness]]
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const entries = [
  ...logisticsToolEntries,
  ...sellSpotToolEntries,
  ...storageToolEntries,
];

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { state: FarmState; code: string; data: Record<string, unknown> } {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { catalog, seed: '1' }) as {
    state: FarmState;
    code: string;
    data: Record<string, unknown>;
  };
}

function cornLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-READY-CORN',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 2',
    moisturePct: 14,
    storageStructureId: 'elevator',
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWith(lot: FarmState['inventory'][number]): FarmState {
  return {
    ...run.state,
    inventory: [...run.state.inventory, lot],
  };
}

describe('pre-sale elevator matrix matches the graded settlement ticket', () => {
  test('a US No. 2 lot advertises the same grade haircut settle_elevator pays', () => {
    const state = stateWith(cornLot());
    const matrix = invoke('get_elevator_matrix', state, {
      lotId: 'L-READY-CORN',
    });
    expect(matrix.code).toBe('OK');
    const dest = matrix.data['dest'] as string;
    const settled = invoke('settle_elevator', state, {
      lotId: 'L-READY-CORN',
      dest,
    });
    expect(settled.code).toBe('OK');
    expect(matrix.data['settlementCents']).toBe(
      settled.data['settlementCents'],
    );
    const lines = matrix.data['ticketLines'] as {
      label: string;
      amountCents: number;
    }[];
    const gradeLine = lines.find((line) => line.label === 'grade_discount');
    expect(gradeLine?.amountCents).toBe(-9_000);
    expect(settled.data['gradeDiscountCents']).toBe(9_000);
  });

  test('a binding lot value cap is a visible line and reconciles to cash', () => {
    const state = stateWith(cornLot({ valueCents: 300_000 }));
    const matrix = invoke('get_elevator_matrix', state, {
      lotId: 'L-READY-CORN',
    });
    expect(matrix.code).toBe('OK');
    const dest = matrix.data['dest'] as string;
    const settled = invoke('settle_elevator', state, {
      lotId: 'L-READY-CORN',
      dest,
    });
    expect(settled.code).toBe('OK');
    expect(matrix.data['settlementCents']).toBe(300_000);
    const lines = settled.data['ticketLines'] as {
      label: string;
      amountCents: number;
    }[];
    expect(
      lines.find((line) => line.label === 'grade_discount')?.amountCents,
    ).toBe(-9_000);
    expect(
      lines.find((line) => line.label === 'lot_value_cap')?.amountCents,
    ).toBe(-160_000);
    expect(settled.data['settlementCents']).toBe(300_000);
  });
});

describe('grade helpers use one rounding order', () => {
  test('gradeDiscountFromPriceCents agrees with qualityAdjustedPriceCents for every grade', () => {
    for (const grade of Object.keys(GRADE_DISCOUNTS)) {
      for (const price of [460, 501, 837]) {
        const adjusted = qualityAdjustedPriceCents(price, grade);
        expect(gradeDiscountFromPriceCents(grade, price, 1_000)).toBe(
          Math.round(price * 1_000) - Math.round(adjusted * 1_000),
        );
      }
    }
  });
});

describe('observation surfaces graded grain and buyer terms', () => {
  test('harvested grain lots outrank inert consumables and buyerTerms survive', () => {
    const grainLots = ['US No. 1', 'US No. 2', 'sample', 'high moisture'].map(
      (grade, index) =>
        cornLot({
          id: `L-900${index}`,
          quantity: 100,
          valueCents: 46_000,
          grade,
          moisturePct: grade === 'high moisture' ? 17.5 : 14,
        }),
    );
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, ...grainLots],
    };
    const observation = buildObservation(state, { navCents: 0 });
    const saleable = observation.sales?.saleableLots ?? [];
    expect(saleable.map((row) => row.lotId)).toEqual([
      'L-9000',
      'L-9001',
      'L-9002',
      'L-9003',
    ]);
    expect(observation.sales?.saleableLotsDropped).toBeGreaterThanOrEqual(4);
    expect(observation.sales?.inventoryLookupTool).toBe('get_inventory');
    expect(observation.sales?.buyerTerms).toBeDefined();
    expect(observation.sales?.buyerTerms?.enablingTool).toBe(
      'get_market_standing',
    );
  });
});

describe('drying regrades grain inside the crop safe band', () => {
  test('corn dried to 14% becomes US No. 1', () => {
    const state = stateWith(
      cornLot({
        id: 'L-DRY-CORN',
        grade: 'high moisture',
        moisturePct: 17.5,
      }),
    );
    const result = invoke('manage_storage', state, {
      action: 'dry_batch',
      lotId: 'L-DRY-CORN',
      targetMoisturePct: 14,
    });
    expect(result.code).toBe('OK');
    const dried = result.state.inventory.find((lot) => lot.id === 'L-DRY-CORN');
    expect(dried?.grade).toBe('US No. 1');
  });
});

describe('wet elevator settlement discloses drying-first comparison', () => {
  test('sell_spot and settle_elevator publish the post-drying grade and saving', () => {
    const spotState = stateWith(
      cornLot({
        id: 'L-WET-SPOT',
        grade: 'high moisture',
        moisturePct: 17.5,
      }),
    );
    const spot = invoke('sell_spot', spotState, {
      crop: 'corn',
      lotId: 'L-WET-SPOT',
      quantity: 1_000,
    });
    expect(spot.code).toBe('OK');
    expect(spot.data['postDryingGrade']).toBe('US No. 1');
    expect(
      spot.data['dryingFirstPriceGainCentsPerUnit'] as number,
    ).toBeGreaterThan(0);
    expect(spot.data['dryingFirstTool']).toBe('manage_storage');
    expect(spot.data['dryingFirstAction']).toBe('dry_batch');

    const elevatorState = stateWith(
      cornLot({
        id: 'L-WET-ELEV',
        grade: 'high moisture',
        moisturePct: 17.5,
      }),
    );
    const elevator = invoke('settle_elevator', elevatorState, {
      lotId: 'L-WET-ELEV',
    });
    expect(elevator.code).toBe('OK');
    expect(elevator.data['postDryingGrade']).toBe('US No. 1');
    expect(elevator.data['dryingFirstTool']).toBe('manage_storage');
    expect(elevator.data['dryingFirstAction']).toBe('dry_batch');
  });
});
