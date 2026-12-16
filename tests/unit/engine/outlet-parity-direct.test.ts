/** Outlet parity: a finished good settles at its register quote, never its book. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../../../src/farmbench/engine/buyer-standing.ts';
import {
  channelPremiumPct,
  directSalePriceCents,
} from '../../../src/farmbench/engine/direct-channels.ts';
import { GRADE_DISCOUNTS } from '../../../src/farmbench/engine/grade-discounts.ts';
import {
  qualityAdjustedPriceCents,
  settledLotPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { finishedGoodPriceCentsPerKg } from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#outlet-parity-direct]]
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

const BOOK_CENTS_PER_KG = 7_918.8;
const QUOTE_CENTS_PER_KG = 8_075;

describe('finished-good settlement ignores its book as a cap', () => {
  test('book 7,918.8c/kg with an 8,075c/kg quote settles 8,075c/kg', () => {
    const pricing = settledLotPriceCents({
      quantity: 10,
      valueCents: Math.round(BOOK_CENTS_PER_KG * 10),
      grade: 'artisan',
      cropId: 'processed_butter',
      marketPriceCentsPerUnit: QUOTE_CENTS_PER_KG,
    });
    // The book is still reported as the accounting basis, but it cannot cap
    // the register quote.
    expect(pricing.settledValueCentsPerUnit).toBe(
      Math.round(BOOK_CENTS_PER_KG),
    );
    expect(pricing.priceCentsPerUnit).toBe(QUOTE_CENTS_PER_KG);
    // The quote is still the ceiling: a book above it never pays more.
    const aboveQuote = settledLotPriceCents({
      quantity: 10,
      valueCents: QUOTE_CENTS_PER_KG * 10 * 2,
      grade: 'artisan',
      cropId: 'processed_butter',
      marketPriceCentsPerUnit: QUOTE_CENTS_PER_KG,
    });
    expect(aboveQuote.priceCentsPerUnit).toBe(QUOTE_CENTS_PER_KG);
  });

  test('an explicit book-is-cost-only input gives non-finished lots the same parity', () => {
    const pricing = settledLotPriceCents({
      quantity: 10,
      valueCents: Math.round(BOOK_CENTS_PER_KG * 10),
      grade: 'artisan',
      bookValueIsCostBasisOnly: true,
      marketPriceCentsPerUnit: QUOTE_CENTS_PER_KG,
    });
    expect(pricing.priceCentsPerUnit).toBe(QUOTE_CENTS_PER_KG);
    // Without the flag the general anti-mint cap still keeps book as a floor
    // for payable cash on an ordinary lot.
    const capped = settledLotPriceCents({
      quantity: 10,
      valueCents: Math.round(BOOK_CENTS_PER_KG * 10),
      grade: 'artisan',
      marketPriceCentsPerUnit: QUOTE_CENTS_PER_KG,
    });
    expect(capped.priceCentsPerUnit).toBe(Math.round(BOOK_CENTS_PER_KG));
  });

  test('a cull still takes the 0.65 haircut', () => {
    expect(GRADE_DISCOUNTS['cull']).toBe(0.65);
    expect(qualityAdjustedPriceCents(1_000, 'cull')).toBe(350);
    const pricing = settledLotPriceCents({
      quantity: 10,
      valueCents: 1_000_000,
      grade: 'cull',
      marketPriceCentsPerUnit: 1_000,
    });
    expect(pricing.priceCentsPerUnit).toBe(350);
  });

  test('processing grades carry no unknown-grade haircut', () => {
    for (const grade of ['artisan', 'preserved', 'frozen', 'cured']) {
      expect(GRADE_DISCOUNTS[grade]).toBe(0);
      expect(qualityAdjustedPriceCents(1_000, grade)).toBe(1_000);
    }
  });
});

describe('sell_direct finished-good outlet', () => {
  const QUANTITY = 10;

  function butterState(): FarmState {
    const base = buildStartingState(fixture());
    const sourceLot = {
      id: 'L-MILK-SOURCE',
      productId: 'milk',
      quantity: 100,
      unit: 'kg',
      valueCents: 50_000,
      grade: 'A',
    } satisfies FarmState['inventory'][number];
    const butterLot = {
      id: 'L-BUTTER-DIRECT',
      productId: 'processed_butter',
      quantity: QUANTITY,
      unit: 'kg',
      valueCents: Math.round(BOOK_CENTS_PER_KG * QUANTITY),
      grade: 'artisan',
      processedFromLotId: sourceLot.id,
    } satisfies FarmState['inventory'][number];
    return {
      ...base,
      livestock: [],
      inventory: [sourceLot, butterLot],
      extendedSystems: {
        ...base.extendedSystems,
        marketSalePaths: { contracts: 0 },
        valueAdded: {
          lines: [],
          batches: [
            {
              id: 'VAL-BATCH-BUTTER',
              lineId: 'VAL-BUTTER-0',
              outputLotId: butterLot.id,
              sourceLotId: sourceLot.id,
              sourceProductId: sourceLot.productId,
              kind: 'butter',
              producedYearIndex: base.clock.yearIndex,
              producedDay: base.clock.day,
              shelfLifeDays: 30,
              spoiled: false,
            },
          ],
        },
      },
    } satisfies FarmState;
  }

  test('pays the register quote over the book and echoes a caller price as ignored', () => {
    const state = butterState();
    const register = finishedGoodPriceCentsPerKg('processed_butter');
    if (register === undefined) throw new Error('no register price');
    const channel = fixture().markets.channels.find(
      (candidate) => candidate.id === 'direct_csa',
    );
    if (channel === undefined) throw new Error('direct_csa channel missing');
    const standing = getBuyerStanding(state, channel.id).score;
    const expected = directSalePriceCents(
      register,
      channelPremiumPct(channel.price_premium_pct),
      standing,
    );
    expect(expected).toBeGreaterThan(Math.round(BOOK_CENTS_PER_KG));
    const result = tool('sell_direct').invoke(
      state,
      {
        channel: channel.id,
        crop: 'processed_butter',
        quantity: QUANTITY,
        priceCentsPerKg: 99_999,
      },
      { catalog: fixture(), seed: 'outlet-parity-direct' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['priceCentsPerUnit']).toBe(expected);
    expect(data['priceCentsPerUnit']).not.toBe(99_999);
    expect(data['ignoredArgs']).toContain('priceCentsPerKg');
    expect(data['revenueCents']).toBe(expected * QUANTITY);
  });
});
