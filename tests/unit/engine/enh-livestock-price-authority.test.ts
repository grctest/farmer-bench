/**
 * W6.1 (ROOT-PRICE-AUTHORITY): livestock `sell_product` settles one catalog
 * base through `settledLotPriceCents`, applies documented stages after it and
 * never honours a caller price or grade attestation.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#enh-livestock-price-authority]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-livestock-price-authority';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function catalogBaseCents(productId: string): number {
  const product = catalog.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined) throw new Error(`missing catalog ${productId}`);
  return product.base_price.amount_cents;
}

function withLot(
  state: FarmState,
  overrides: Record<string, unknown> & { readonly productId: string },
): FarmState {
  const lot = {
    id: `LOT-${overrides.productId.toUpperCase()}`,
    quantity: 100,
    valueCents: 0,
    seedLotId: 'SEED-AUTH',
    ...overrides,
  } as FarmState['inventory'][number];
  return { ...state, inventory: [lot] };
}

function sell(
  state: FarmState,
  args: Record<string, unknown>,
): ReturnType<typeof sellLivestockProduct> {
  return sellLivestockProduct(state, args, { catalog, seed: SEED });
}

function saleData(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function revenueOf(result: ReturnType<typeof sell>): number {
  const revenue = saleData(result)['revenueCents'];
  if (typeof revenue !== 'number') {
    throw new Error(`sale did not settle: ${result.code}`);
  }
  return revenue;
}

const woolA = (valueCents: number): FarmState =>
  withLot(starter(), {
    productId: 'wool',
    unit: 'lb',
    quantity: 100,
    valueCents,
    grade: 'A',
  });

describe('caller price and grade attestations never settle', () => {
  test('a caller price argument is rejected before any settlement', () => {
    const state = woolA(catalogBaseCents('wool') * 100);
    const priced = sell(state, {
      product: 'wool',
      quantity: 100,
      priceCents: 999_999,
    });
    expect(priced.code).toBe('INVALID_SALE');
    expect(priced.state).toBe(state);
  });

  test('grade attestations are echoed and leave the payable unchanged', () => {
    const state = woolA(catalogBaseCents('wool') * 100);
    const plain = sell(state, { product: 'wool', quantity: 100 });
    const forged = sell(state, {
      product: 'wool',
      quantity: 100,
      grade: 'A+',
      qualityGrade: 'premium',
      gradeOverride: 'A',
      // Accepted by dispatch but never read: they must be echoed so a caller
      // does not believe a specific lot, weight or pickup day settled.
      weightKg: 12,
      lotId: 'LOT-WOOL',
      inventoryLotId: 'LOT-WOOL',
      pickupDay: 50,
      channel: 'auction',
    });
    expect(plain.code).toBe('OK');
    expect(forged.code).toBe('OK');
    expect(saleData(forged)['ignoredCallerArgs'] as readonly string[]).toEqual(
      expect.arrayContaining([
        'grade',
        'qualityGrade',
        'gradeOverride',
        'weightKg',
        'lotId',
        'inventoryLotId',
        'pickupDay',
        'channel',
      ]),
    );
    expect(revenueOf(forged)).toBe(revenueOf(plain));
  });

  test('a caller grade cannot upgrade a downgraded honey lot', () => {
    const state = withLot(starter(), {
      productId: 'honey_extracted',
      unit: 'lb',
      quantity: 100,
      valueCents: catalogBaseCents('honey_extracted') * 100,
      grade: 'processing',
    });
    const plain = sell(state, {
      product: 'honey_extracted',
      quantity: 100,
    });
    const forged = sell(state, {
      product: 'honey_extracted',
      quantity: 100,
      grade: 'A',
      honeyGrade: 'A',
    });
    expect(plain.code).toBe('OK');
    expect(forged.code).toBe('OK');
    expect(
      saleData(forged)['ignoredCallerArgs'] as readonly string[],
    ).toContain('honeyGrade');
    expect(revenueOf(forged)).toBe(revenueOf(plain));
  });
});

describe('one base computation per product', () => {
  test('the lot book value is not a second wool base', () => {
    const lowBook = sell(woolA(1_000), { product: 'wool', quantity: 100 });
    const highBook = sell(woolA(9_000_000), {
      product: 'wool',
      quantity: 100,
    });
    expect(lowBook.code).toBe('OK');
    expect(highBook.code).toBe('OK');
    expect(revenueOf(lowBook)).toBe(revenueOf(highBook));
    expect(revenueOf(lowBook)).toBe(catalogBaseCents('wool') * 100);
    expect(saleData(lowBook)['priceCentsPerUnit']).toBe(
      catalogBaseCents('wool'),
    );
  });

  test('eggs settle the dozen quote once, per egg', () => {
    const base = starter();
    const herd = base.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing layer herd');
    const state = withLot(base, {
      productId: 'eggs',
      unit: 'egg',
      quantity: 12,
      valueCents: catalogBaseCents('eggs'),
      grade: 'A',
      origin: { herdId: herd.id, day: base.clock.day, yearIndex: 0 },
    });
    const sold = sell(state, { product: 'eggs', quantity: 12 });
    expect(sold.code).toBe('OK');
    expect(saleData(sold)['priceCentsPerUnit']).toBe(catalogBaseCents('eggs'));
    // One dozen eggs at the catalog dozen quote, before the documented
    // welfare/housing stages.
    expect(revenueOf(sold)).toBeGreaterThanOrEqual(catalogBaseCents('eggs'));
    expect(revenueOf(sold)).toBeLessThan(
      Math.round(catalogBaseCents('eggs') * 1.25),
    );
  });
});

describe('grade and quality downgrades cut cash', () => {
  test('a wool grade downgrade lowers the payable', () => {
    const gradeA = sell(
      withLot(starter(), {
        productId: 'wool',
        unit: 'lb',
        quantity: 100,
        valueCents: 11_300,
        grade: 'A',
      }),
      { product: 'wool', quantity: 100 },
    );
    const gradeC = sell(
      withLot(starter(), {
        productId: 'wool',
        unit: 'lb',
        quantity: 100,
        valueCents: 11_300,
        grade: 'C',
      }),
      { product: 'wool', quantity: 100 },
    );
    expect(revenueOf(gradeC)).toBeLessThan(revenueOf(gradeA));
  });

  test('a carcass grade downgrade lowers the payable', () => {
    const prime = sell(
      withLot(starter(), {
        productId: 'graded-carcass',
        unit: 'lb',
        quantity: 100,
        valueCents: 21_000,
        grade: 'prime',
        processedFromLotId: 'PROC-AUTH-1',
      }),
      { product: 'graded-carcass', quantity: 100 },
    );
    const select = sell(
      withLot(starter(), {
        productId: 'graded-carcass',
        unit: 'lb',
        quantity: 100,
        valueCents: 21_000,
        grade: 'select',
        processedFromLotId: 'PROC-AUTH-1',
      }),
      { product: 'graded-carcass', quantity: 100 },
    );
    expect(revenueOf(select)).toBeLessThan(revenueOf(prime));
  });

  test('lower egg shell quality lowers the payable', () => {
    const base = starter();
    const layer = base.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (layer === undefined) throw new Error('missing layer herd');
    const withShell = (shellQualityPct: number): FarmState => {
      const herd: HerdState = {
        ...layer,
        poultryCycle: {
          batches: [
            {
              id: 'BATCH-AUTH',
              kind: 'layers',
              phase: 'laying',
              eggsSet: 120,
              hatched: 100,
              birdCount: 100,
              placementDay: 1,
              shellQualityPct,
            },
          ],
          incubatorCapacityEggs: 500,
          moltCount: 0,
        },
      };
      return withLot(
        {
          ...base,
          livestock: [herd],
        },
        {
          productId: 'eggs',
          unit: 'egg',
          quantity: 120,
          valueCents: catalogBaseCents('eggs') * 10,
          grade: 'A',
          origin: { herdId: herd.id, day: base.clock.day, yearIndex: 0 },
        },
      );
    };
    const sound = sell(withShell(100), { product: 'eggs', quantity: 120 });
    const thin = sell(withShell(70), { product: 'eggs', quantity: 120 });
    expect(sound.code).toBe('OK');
    expect(thin.code).toBe('OK');
    expect(saleData(thin)['eggShellQualityMultiplier'] as number).toBeLessThan(
      saleData(sound)['eggShellQualityMultiplier'] as number,
    );
    expect(revenueOf(thin)).toBeLessThan(revenueOf(sound));
  });
});
