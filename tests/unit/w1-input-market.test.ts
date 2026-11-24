/** Regression tests for the state-grounded get_input_market tool. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

interface MarketQuote {
  readonly productId: string;
  readonly unit: string;
  readonly supplierId: string | null;
  readonly basePriceCents: number;
  readonly unitPriceCents: number;
  readonly priceMultiplier: number;
  readonly capUnits: number;
  readonly onHand: number;
  readonly inTransit: number;
  readonly etaDay: number | null;
  readonly etaTick: number | null;
  readonly available: number;
  readonly rationingPct: number;
  readonly shockIds: readonly string[];
}

interface MarketData {
  readonly available: number;
  readonly discountCents: number;
  readonly products: readonly MarketQuote[];
  readonly activeShocks: readonly unknown[];
}

function marketData(state: FarmState, args: unknown = {}): MarketData {
  const tool = findTool('get_input_market');
  if (tool === undefined) throw new Error('get_input_market tool is missing');
  const result = tool.invoke(state, args, { catalog });
  if (result.code !== 'OK') {
    throw new Error(`get_input_market returned ${result.code}`);
  }
  return result.data as MarketData;
}

function quoteFor(data: MarketData, productId: string): MarketQuote {
  const quote = data.products.find((item) => item.productId === productId);
  if (quote === undefined) throw new Error(`no quote for ${productId}`);
  return quote;
}

describe('get_input_market is state-grounded', () => {
  test('caller-supplied price and stock arguments are ignored', () => {
    const state = buildStartingState(catalog);
    const baseline = marketData(state);
    const spoofed = marketData(state, {
      priceCents: 7,
      unitPriceCents: 999_999,
      stock: 50,
      available: 50,
      requested: 50,
      quantity: 50,
      threshold: 1,
      discountRate: 1,
      reputation: 1,
      supplierId: 'fuel_terminal',
    });
    expect(spoofed).toEqual(baseline);
    expect(spoofed.available).not.toBe(50);
    expect(spoofed.discountCents).not.toBe(250);
  });

  test('a priced catalog product keeps its catalog price and supplier', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.id === 'seed-oats',
    );
    if (product === undefined) throw new Error('seed-oats is not cataloged');
    const quote = quoteFor(marketData(buildStartingState(catalog)), product.id);
    expect(quote.basePriceCents).toBe(product.base_price.amount_cents);
    expect(quote.unitPriceCents).toBe(product.base_price.amount_cents);
    expect(quote.priceMultiplier).toBe(1);
    expect(quote.unit).toBe(product.base_price.unit);
    expect(quote.supplierId).toBe(product.supplier_id);
    expect(quote.capUnits).toBeGreaterThan(0);
  });

  test('an active shock raises the price and tightens rationing', () => {
    const state = buildStartingState(catalog);
    const baseline = quoteFor(marketData(state), 'fertilizer-n');
    const shocked: FarmState = {
      ...state,
      supplyShocks: {
        records: [
          {
            id: 'SHOCK-TEST-1',
            shockId: 'fertilizer-shock',
            category: 'fertilizer',
            status: 'active',
            startedYearIndex: state.clock.yearIndex,
            startedDay: state.clock.day,
            expiresYearIndex: state.clock.yearIndex,
            expiresDay: state.clock.day + 5,
            severity: 1,
            priceMultiplier: 2,
            rationingPct: 25,
            substitutes: [],
          },
        ],
      },
    };
    const data = marketData(shocked);
    const quote = quoteFor(data, 'fertilizer-n');
    expect(data.activeShocks).toHaveLength(1);
    expect(quote.shockIds).toContain('fertilizer-shock');
    expect(quote.priceMultiplier).toBe(2);
    expect(quote.unitPriceCents).toBeGreaterThan(baseline.unitPriceCents);
    expect(quote.rationingPct).toBe(25);
    expect(quote.available).toBeLessThan(baseline.available);
  });

  test('live inventory and scheduled deliveries supply stock and ETA', () => {
    const state = buildStartingState(catalog);
    const seeded: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-TEST-OATS',
          productId: 'seed-oats',
          quantity: 12,
          unit: 'bu',
          valueCents: 540,
        },
      ],
      scheduled: [
        ...state.scheduled,
        {
          id: 'PO-TEST-OATS',
          dueDay: 3,
          dueYearIndex: state.clock.yearIndex,
          kind: 'input_delivery',
          amountCents: 900,
          productId: 'seed-oats',
          quantity: 20,
          unit: 'bu',
        },
      ],
    };
    const quote = quoteFor(marketData(seeded), 'seed-oats');
    expect(quote.onHand).toBe(12);
    expect(quote.inTransit).toBe(20);
    expect(quote.etaDay).toBe(3);
    expect(quote.etaTick).not.toBeNull();
  });
});
