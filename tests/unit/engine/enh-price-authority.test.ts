/** Regressions for one lot-price authority across sale outlets (W3.2). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { GRADE_DISCOUNTS } from '../../../src/farmbench/engine/grade-discounts.ts';
import {
  marketPriceUnit,
  sellSpotLot,
  spotQuoteForLot,
} from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { finishedGoodPriceCentsPerKg } from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-price-authority]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function fixture() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function sunflowerLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-SUNFLOWER-AUTH',
    productId: 'sunflower',
    quantity: 3_000,
    unit: 'lb',
    valueCents: 75_000,
    moisturePct: 8,
    grade: 'US No. 1',
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWithLot(lot: FarmState['inventory'][number]): FarmState {
  return { ...buildStartingState(fixture()), inventory: [lot] };
}

function saleData(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('sunflower pound-quote authority', () => {
  test('the market quote unit is pounds, matching the catalog and harvest lot', () => {
    expect(marketPriceUnit('sunflower')).toBe('lb');
  });

  test('the oil buyer pays the per-pound quote instead of dividing it by test weight', () => {
    const state = stateWithLot(sunflowerLot());
    const spot = spotQuoteForLot(state, 'L-SUNFLOWER-AUTH').priceCentsPerUnit;
    const result = tool('sell_direct').invoke(
      state,
      { channel: 'oil_crush', crop: 'sunflower', quantity: 3_000 },
      { catalog: fixture(), seed: 'price-authority-sunflower' },
    );
    expect(result.code).toBe('OK');
    const data = saleData(result);
    // The catalog quote is 25c/lb. The pre-fix path divided it by the 30 lb/bu
    // test weight (about 1c/lb), underpaying the same lot roughly 25x.
    expect(data['priceCentsPerUnit'] as number).toBeGreaterThanOrEqual(20);
    expect(data['revenueCents'] as number).toBeGreaterThan(50_000);
    // Both outlets resolve the same pound from the same authority; the direct
    // channel differs only by its published premium band.
    expect(spot).toBeGreaterThanOrEqual(20);
    expect(data['priceCentsPerUnit'] as number).toBeLessThanOrEqual(
      Math.round(spot * 1.1),
    );
  });
});

describe('caller price attestations never settle', () => {
  function cornState(): FarmState {
    const base = buildStartingState(fixture());
    return {
      ...base,
      inventory: [
        {
          id: 'L-CORN-AUTH',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 0,
          grade: 'US No. 1',
          storageStructureId: 'elevator',
        } as FarmState['inventory'][number],
      ],
    };
  }

  test('a caller price below or above the quote settles at the canonical quote', () => {
    const state = cornState();
    const canonical = spotQuoteForLot(state, 'L-CORN-AUTH').priceCentsPerUnit;
    expect(canonical).toBeGreaterThan(2);
    const settle = (priceCents: number) =>
      sellSpotLot(state, 'L-CORN-AUTH', 'corn', 100, priceCents, state.clock)
        .grossRevenueCents;
    const honest = settle(canonical);
    expect(settle(Math.max(1, Math.floor(canonical / 2)))).toBe(honest);
    expect(settle(canonical * 1.5)).toBe(honest);
  });
});

describe('finished flower goods share one grade authority', () => {
  const QUANTITY = 10;
  const REGISTER_CENTS_PER_KG =
    finishedGoodPriceCentsPerKg('processed_bouquet') ?? 0;

  async function bouquetRun(grade: string) {
    const run = await createRun({ seed: `price-authority-bouquet-${grade}` });
    const state = run.state;
    const sourceLot = {
      id: 'L-FLOWER-SOURCE',
      productId: 'cut_flowers',
      quantity: QUANTITY,
      unit: 'bunch',
      valueCents: 5_000,
      grade,
    } satisfies FarmState['inventory'][number];
    const bouquetLot = {
      id: 'L-BOUQUET',
      productId: 'processed_bouquet',
      quantity: QUANTITY,
      unit: 'kg',
      valueCents: 1_000,
      grade,
      processedFromLotId: sourceLot.id,
    } satisfies FarmState['inventory'][number];
    return {
      ...run,
      state: {
        ...state,
        livestock: [],
        inventory: [...state.inventory, sourceLot, bouquetLot],
        extendedSystems: {
          ...state.extendedSystems,
          marketSalePaths: { contracts: 0 },
          valueAdded: {
            lines: [],
            batches: [
              {
                id: 'VAL-BATCH-BOUQUET',
                lineId: 'VAL-BOUQUET-0',
                outputLotId: bouquetLot.id,
                sourceLotId: sourceLot.id,
                sourceProductId: sourceLot.productId,
                kind: 'bouquet',
                producedYearIndex: state.clock.yearIndex,
                producedDay: state.clock.day,
                shelfLifeDays: 10,
                spoiled: false,
              },
            ],
          },
        },
      } satisfies FarmState,
    };
  }

  function sellBouquet(
    run: Awaited<ReturnType<typeof bouquetRun>>,
  ): Record<string, unknown> {
    const result = tool('sell_product').invoke(
      run.state,
      { product: 'processed_bouquet', quantity: QUANTITY },
      { catalog: run.catalog, seed: run.seed },
    );
    expect(result.code).toBe('OK');
    return saleData(result);
  }

  test('sell_product applies the persisted florist grade like sell_direct', async () => {
    const premium = sellBouquet(await bouquetRun('florist_a'));
    const cull = sellBouquet(await bouquetRun('florist_c'));
    expect(premium['priceCentsPerKg']).toBe(REGISTER_CENTS_PER_KG);
    expect(cull['priceCentsPerKg']).toBe(
      Math.round(
        REGISTER_CENTS_PER_KG * (1 - (GRADE_DISCOUNTS['florist_c'] ?? 0)),
      ),
    );
    expect(cull['revenueCents'] as number).toBeLessThan(
      premium['revenueCents'] as number,
    );
  });
});

describe('grade downgrades cut cash at every outlet', () => {
  test('a sample sunflower lot pays less than a sound lot at the oil buyer and spot', () => {
    const sound = stateWithLot(sunflowerLot());
    const sample = stateWithLot(sunflowerLot({ grade: 'sample' }));
    const direct = (state: FarmState) => {
      const result = tool('sell_direct').invoke(
        state,
        { channel: 'oil_crush', crop: 'sunflower', quantity: 3_000 },
        { catalog: fixture(), seed: 'price-authority-grade' },
      );
      expect(result.code).toBe('OK');
      return saleData(result)['revenueCents'] as number;
    };
    expect(direct(sample)).toBeLessThan(direct(sound));

    const spot = (state: FarmState) =>
      spotQuoteForLot(state, 'L-SUNFLOWER-AUTH').priceCentsPerUnit;
    expect(spot(sample)).toBeLessThan(spot(sound));
  });
});
