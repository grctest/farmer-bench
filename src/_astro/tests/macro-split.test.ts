import { describe, expect, test } from 'bun:test';
import type { InboxEntryView } from '../src/api/types.ts';
import { inputPriceSplitRows } from '../src/game/input-price-split.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#macro-split]]
function entry(details: InboxEntryView['details']): InboxEntryView {
  return {
    id: 'INBOX-1',
    tool: 'get_input_market',
    code: 'OK',
    text: 'input market',
    at: '2026-01-01T00:00:00.000Z',
    ...(details === undefined ? {} : { details }),
  };
}

const catalog = [
  {
    productId: 'fertilizer_urea',
    name: 'Urea',
    unit: 'ton',
    basePriceCents: 45_000,
  },
];

describe('input price split', () => {
  test('catalog rows show the base price and never a beta or quote', () => {
    const [row] = inputPriceSplitRows(catalog, undefined);
    expect(row).toMatchObject({
      productId: 'fertilizer_urea',
      basePriceCents: 45_000,
      source: 'catalog base',
    });
    expect(row?.quoteCents).toBeUndefined();
    expect(row?.betaCommodity).toBeUndefined();
    expect(row?.supplyFactor).toBeUndefined();
  });

  test('nested tool payload details do not fabricate a per-product split', () => {
    const [row] = inputPriceSplitRows(catalog, [
      entry({ available: 120, discountCents: 0 }),
    ]);
    expect(row?.source).toBe('catalog base');
    expect(row?.quoteCents).toBeUndefined();
  });

  test('flat published details overlay the catalog base exactly', () => {
    const [row] = inputPriceSplitRows(catalog, [
      entry({
        productId: 'fertilizer_urea',
        basePriceCents: 45_000,
        unitPriceCents: 47_250,
        commodityMovePct: 5,
        betaCommodity: 0.35,
        betaEnergy: 0.25,
        energyMovePct: 0,
        priceMultiplier: 1.2,
        supplierStandingPriceMultiplier: 1.01,
      }),
    ]);
    expect(row).toMatchObject({
      productId: 'fertilizer_urea',
      name: 'Urea',
      unit: 'ton',
      basePriceCents: 45_000,
      quoteCents: 47_250,
      marketMovePct: 5,
      betaCommodity: 0.35,
      betaEnergy: 0.25,
      energyMovePct: 0,
      supplyFactor: 1.2,
      supplierFactor: 1.01,
      source: 'tool readout',
    });
  });

  test('a readout without a quote leaves the catalog base in place', () => {
    const [row] = inputPriceSplitRows(catalog, [
      entry({ productId: 'fertilizer_urea', betaCommodity: 0.35 }),
    ]);
    expect(row?.source).toBe('catalog base');
    expect(row?.basePriceCents).toBe(45_000);
    expect(row?.betaCommodity).toBeUndefined();
  });
});
