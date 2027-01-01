/** Acceptance tests for the fail-closed contract sale gate and byproduct settlement. */
import { describe, expect, test } from 'bun:test';
import markets from '../src/farmbench/catalog/data/markets/markets.json';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { applyFieldOperationCompletion } from '../src/farmbench/engine/crop-operations.ts';
import {
  contractSaleRefusal,
  NO_CONTRACT_CODE,
  STRAW_INCOME_POST_KEY,
  settledLotPriceCents,
  strawIncomeAlreadyPosted,
  strawIncomeOnceKey,
  UNSELLABLE_CROP_CODE,
  unsellableCropRefusal,
} from '../src/farmbench/engine/market-sale-paths.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import {
  CONTRACT_FALLBACK_AUTHORISED_CROPS,
  CONTRACT_SALE_STRICT_CROPS,
  contractSaleMode,
  contractSettlementMode,
} from '../src/farmbench/engine/timing-curves.ts';

// @lat: [[unit-root#Top-level tests#contract-sale-gate]]
const catalog = await loadCatalogBundle();

function pricedLot() {
  return {
    quantity: 100,
    valueCentsPerUnit: 500,
    marketPriceCentsPerUnit: 600,
    grade: 'US No. 1',
  };
}

describe('T06-01 cover_mix is not advertised as sellable', () => {
  test('cover_mix is absent from the previously sellable channels', () => {
    for (const channelId of ['spot_elevator', 'direct_csa']) {
      const channel = markets.channels.find((entry) => entry.id === channelId);
      expect(channel?.crop_ids).not.toContain('cover_mix');
    }
    expect(
      markets.channels.filter((channel) =>
        channel.crop_ids.includes('cover_mix'),
      ),
    ).toHaveLength(1);
  });

  test('an unquoted crop is refused with UNSELLABLE_CROP, not paid from lot value', () => {
    const settled = settledLotPriceCents({
      ...pricedLot(),
      marketPriceCentsPerUnit: 0,
      basePriceCentsPerUnit: null,
      cropId: 'cover_mix',
      valueCents: 50_000,
    });
    expect(settled.priceCentsPerUnit).toBe(0);
    expect(settled.settledValueCentsPerUnit).toBeNull();
    expect(settled.refusal?.code).toBe(UNSELLABLE_CROP_CODE);
    expect(unsellableCropRefusal('cover_mix').code).toBe(UNSELLABLE_CROP_CODE);
  });
});

describe('T06-01 fail-closed contract sale gate', () => {
  test('strict crops refuse sale without a signed buyer but keep harvest fallback', () => {
    for (const cropId of CONTRACT_SALE_STRICT_CROPS) {
      expect(contractSaleMode(cropId, false)).toBe('no_contract');
      expect(contractSaleMode(cropId, true)).toBe('contract');
      expect(contractSettlementMode(cropId, false)).toBe('spot_fallback');
    }
  });

  test('only explicitly authorised crops retain the priced fallback', () => {
    for (const cropId of CONTRACT_FALLBACK_AUTHORISED_CROPS) {
      expect(contractSaleMode(cropId, false)).toBe('spot_fallback');
    }
    expect(contractSaleMode('corn', false)).toBe('contract');
    expect(contractSaleMode('cover_mix', false)).toBe('contract');
  });

  test('settlement refuses a strict crop lot and settles it with a signed buyer', () => {
    const unsigned = settledLotPriceCents({
      ...pricedLot(),
      cropId: 'potato',
    });
    expect(unsigned.priceCentsPerUnit).toBe(0);
    expect(unsigned.refusal?.code).toBe(NO_CONTRACT_CODE);
    expect(unsigned.refusal?.enablingTool).toBe('sign_marketing_contract');

    const signed = settledLotPriceCents({
      ...pricedLot(),
      cropId: 'potato',
      hasStateSignedBuyer: true,
    });
    expect(signed.refusal).toBeUndefined();
    expect(signed.priceCentsPerUnit).toBe(500);
  });

  test('the signed-buyer verdict is derived from persisted contract state', () => {
    const contracts = [
      { cropId: 'potato', status: 'filled' },
      { cropId: 'pumpkin', status: 'open' },
    ];
    expect(contractSaleRefusal({ cropId: 'potato', contracts })?.code).toBe(
      NO_CONTRACT_CODE,
    );
    expect(contractSaleRefusal({ cropId: 'pumpkin', contracts })).toBeNull();
    expect(contractSaleRefusal({ cropId: 'corn', contracts })).toBeNull();
  });
});

describe('T06-01 straw byproduct income is deferred to sale', () => {
  test('bale_straw is inventory-only and leaves income unposted', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const withResidue = {
      ...state,
      fields: [{ ...field, residueKgHa: 1_000 }],
    };
    const order = {
      id: 'WO-T06-01-BALE',
      operation: 'bale_straw',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
    } as unknown as Parameters<typeof applyFieldOperationCompletion>[1];
    const next = applyFieldOperationCompletion(withResidue, order, state.clock);
    const lot = next.inventory.find(
      (candidate) => candidate.id === 'L-WO-T06-01-BALE-STRAW',
    );
    expect(lot?.quantity).toBeGreaterThan(0);
    expect(lot?.incomePostedStamp).toBeNull();
    expect(next.ledger.postings.length).toBe(state.ledger.postings.length);
    expect(
      next.ledger.postings.some((posting) =>
        posting.entries.some((entry) => entry.accountId === 'other_income'),
      ),
    ).toBe(false);
    expect(next.fields[0]?.residueKgHa).toBe(0);
  });

  test('an income-posted stamp blocks a second value-based settlement', () => {
    const stamp = strawIncomeOnceKey('L-T06-01-STRAW');
    expect(stamp).toBe(`${STRAW_INCOME_POST_KEY}:L-T06-01-STRAW`);
    expect(
      strawIncomeAlreadyPosted({ incomePostedStamp: STRAW_INCOME_POST_KEY }),
    ).toBe(true);
    expect(strawIncomeAlreadyPosted({ incomePostedStamp: null })).toBe(false);
    const settled = settledLotPriceCents({
      ...pricedLot(),
      cropId: 'corn',
      valueCents: 50_000,
      incomePostedStamp: STRAW_INCOME_POST_KEY,
    });
    expect(settled.settledValueCentsPerUnit).toBeNull();
    expect(settled.priceCentsPerUnit).toBe(600);
  });
});
