/** Acceptance tests for T11-02 byproduct sale income timing and cover_mix refusal. */
import { describe, expect, test } from 'bun:test';
import markets from '../src/farmbench/catalog/data/markets/markets.json';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../src/farmbench/engine/crop-operations.ts';
import {
  STRAW_INCOME_POST_KEY,
  settledLotPriceCents,
  strawIncomeAlreadyPosted,
  strawIncomeOnceKey,
  UNSELLABLE_CROP_CODE,
} from '../src/farmbench/engine/market-sale-paths.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';

// @lat: [[unit-root#Top-level tests#byproduct-sale]]
const catalog = await loadCatalogBundle();

function pricedLot() {
  return {
    quantity: 100,
    valueCentsPerUnit: 500,
    valueCents: 50_000,
    marketPriceCentsPerUnit: 600,
    grade: 'US No. 1',
  };
}

describe('T11-02 straw income is booked only at sale', () => {
  test('bale creation is inventory-only with an unposted stamp', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const withResidue = {
      ...state,
      fields: [{ ...field, residueKgHa: 1_000 }],
    };
    const order = {
      id: 'WO-T11-02-BALE',
      operation: 'bale_straw',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const next = applyFieldOperationCompletion(withResidue, order, state.clock);
    const lot = next.inventory.find(
      (candidate) => candidate.id === 'L-WO-T11-02-BALE-STRAW',
    );
    expect(lot?.productId).toBe('straw-bedding');
    expect(lot?.quantity).toBeGreaterThan(0);
    expect(lot?.valueCents).toBeGreaterThan(0);
    expect(lot?.incomePostedStamp).toBeNull();
    expect(next.ledger.postings.length).toBe(state.ledger.postings.length);
    expect(
      next.ledger.postings.some((posting) =>
        posting.entries.some((entry) => entry.accountId === 'other_income'),
      ),
    ).toBe(false);
  });

  test('an unposted lot settles from its value at sale', () => {
    const settled = settledLotPriceCents({
      ...pricedLot(),
      cropId: 'corn',
      incomePostedStamp: null,
    });
    expect(settled.settledValueCentsPerUnit).toBe(500);
    expect(settled.priceCentsPerUnit).toBe(500);
  });

  test('an income-posted stamp blocks a second value-based booking', () => {
    expect(strawIncomeOnceKey('L-STRAW')).toBe(
      `${STRAW_INCOME_POST_KEY}:L-STRAW`,
    );
    expect(
      strawIncomeAlreadyPosted({ incomePostedStamp: STRAW_INCOME_POST_KEY }),
    ).toBe(true);
    expect(strawIncomeAlreadyPosted({ incomePostedStamp: null })).toBe(false);
    const settled = settledLotPriceCents({
      ...pricedLot(),
      cropId: 'corn',
      incomePostedStamp: STRAW_INCOME_POST_KEY,
    });
    expect(settled.settledValueCentsPerUnit).toBeNull();
    expect(settled.priceCentsPerUnit).toBe(600);
  });
});

describe('T11-02 cover_mix cannot be settled as a sale', () => {
  test('a null base price is refused even with a positive market quote', () => {
    const refused = settledLotPriceCents({
      ...pricedLot(),
      cropId: 'cover_mix',
      basePriceCentsPerUnit: null,
    });
    expect(refused.priceCentsPerUnit).toBe(0);
    expect(refused.settledValueCentsPerUnit).toBeNull();
    expect(refused.refusal?.code).toBe(UNSELLABLE_CROP_CODE);
    expect(refused.refusal?.crop).toBe('cover_mix');
  });

  test('cover_mix is absent from sellable channels', () => {
    for (const channelId of ['spot_elevator', 'direct_csa']) {
      const channel = markets.channels.find((entry) => entry.id === channelId);
      expect(channel?.crop_ids).not.toContain('cover_mix');
    }
    expect(
      markets.channels
        .filter((channel) => channel.channel_type !== 'contract')
        .flatMap((channel) => channel.crop_ids),
    ).not.toContain('cover_mix');
  });
});
