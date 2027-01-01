/** Seeded buyer-ranking counterfactuals: basis flips, premium gates, bypass flags. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  deriveBuyerTerms,
  logisticsToolEntries,
  rankHaulDestinations,
} from '../../src/farmbench/tools/registry/logistics.ts';

// @lat: [[unit#Unit test suite#sales-tails-ranking]]
const catalog = await loadCatalogBundle();

function stateWithPrice(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    market: {
      ...(base.market ?? {}),
      pricesCents: { ...(base.market?.pricesCents ?? {}), corn: 500 },
    },
  };
}

function twoBuyerContext() {
  return {
    catalog: {
      grainHandling: { profiles: [] },
      markets: {
        channels: [
          {
            id: 'spot_elevator',
            name: 'Spot',
            channel_type: 'elevator' as const,
            crop_ids: ['corn'],
            delivery_slots: ['morning'],
            provenance: { source: 'estimate', confidence: 'low' },
          },
          {
            id: 'coop_contract',
            name: 'Co-op',
            channel_type: 'coop' as const,
            crop_ids: ['corn'],
            delivery_slots: ['morning'],
            price_premium_pct: 10,
            provenance: { source: 'estimate', confidence: 'low' },
          },
        ],
      },
    },
    seed: 'sales-tails-ranking',
  };
}

describe('sales tails: buyer ranking', () => {
  test('catalog premium terms are derived from engine state', () => {
    const state = stateWithPrice();
    const terms = deriveBuyerTerms(state, twoBuyerContext() as never, 500);
    expect(terms['coop_contract']?.premiumCentsPerBu).toBe(50);
    expect(terms['spot_elevator']).toBeUndefined();
  });

  test('state-backed basis can flip the ranked winner', () => {
    const state = stateWithPrice();
    const plain = rankHaulDestinations(
      state,
      twoBuyerContext() as never,
      'corn',
      100,
      14,
    );
    expect(plain.map((offer) => offer.buyerId)).toEqual([
      'coop_contract',
      'spot_elevator',
    ]);
    const demoted: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          counterpartyStanding: { coop_contract: 10 },
        },
      },
    };
    const shifted = rankHaulDestinations(
      demoted,
      twoBuyerContext() as never,
      'corn',
      100,
      14,
    );
    expect(shifted[0]?.buyerId).toBe('spot_elevator');
    expect(
      shifted.find((offer) => offer.buyerId === 'coop_contract')?.basisCents,
    ).toBeLessThan(0);
  });

  test('premium direct channels enter only when their gates pass', () => {
    const state = stateWithPrice();
    const context = {
      catalog: {
        grainHandling: { profiles: [] },
        markets: {
          channels: [
            {
              id: 'spot_elevator',
              name: 'Spot',
              channel_type: 'elevator' as const,
              crop_ids: ['corn'],
              delivery_slots: ['morning'],
              provenance: { source: 'estimate', confidence: 'low' },
            },
            {
              id: 'direct_csa',
              name: 'CSA',
              channel_type: 'direct' as const,
              crop_ids: ['corn'],
              delivery_slots: ['afternoon'],
              price_premium_pct: 22,
              daily_capacity_units: 100,
              provenance: { source: 'estimate', confidence: 'low' },
            },
          ],
        },
      },
      seed: 'sales-tails-premium',
    };
    const open = rankHaulDestinations(state, context as never, 'corn', 50, 14);
    expect(open[0]?.buyerId).toBe('direct_csa');
    const soldOut: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          directSales: { 'direct_csa:corn': 100 },
          directSalesDay: state.clock.day,
          directSalesYearIndex: state.clock.yearIndex,
        },
      },
    };
    const gated = rankHaulDestinations(
      soldOut,
      context as never,
      'corn',
      50,
      14,
    );
    expect(gated.map((offer) => offer.buyerId)).not.toContain('direct_csa');
  });

  test('an explicit dest is flagged as bypassing ranking', () => {
    const state: FarmState = {
      ...stateWithPrice(),
      inventory: [
        ...stateWithPrice().inventory,
        {
          id: 'L-TAILS-RANK',
          productId: 'corn',
          quantity: 100,
          unit: 'bu' as const,
          valueCents: 50_000,
          grade: 'US No. 1',
          moisturePct: 14,
        },
      ],
    };
    const tool = logisticsToolEntries.find(
      (entry) => entry.tool.name === 'get_elevator_matrix',
    );
    if (tool === undefined) throw new Error('missing matrix tool');
    const best = tool.tool.invoke(
      state,
      { lotId: 'L-TAILS-RANK' },
      { catalog },
    );
    const bestData = best.data as { rankedBuyerId: string };
    const bypassed = tool.tool.invoke(
      state,
      { lotId: 'L-TAILS-RANK', dest: 'spot_elevator' },
      { catalog },
    );
    const bypassData = bypassed.data as {
      rankingBypassed: boolean;
      rankedBuyerId: string;
    };
    // Direct channels sell through direct rails, so the elevator matrix ranks
    // the elevator/co-op set; the explicit non-top dest is flagged as a bypass.
    expect(bestData.rankedBuyerId).toBe('coop_contract');
    expect(bypassData.rankingBypassed).toBe(
      bestData.rankedBuyerId !== 'spot_elevator',
    );
    expect(bypassData.rankedBuyerId).toBe('coop_contract');
  });
});
