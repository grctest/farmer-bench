import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { getBuyerStanding } from '../src/farmbench/engine/buyer-standing.ts';
import {
  directLabourCostCents,
  directSalePriceCents,
} from '../src/farmbench/engine/direct-channels.ts';
import { FLOWER_SALE_UNIT } from '../src/farmbench/engine/flower-contract.ts';
import {
  FLORIST_DEMAND_MIN_BUNCHES,
  FLORIST_DEMAND_MIN_SHARE_PER_ACRE,
  floristDemandCapBunches,
  floristDirectChannelTerms,
  flowerDemandHeadroom,
  flowerEnterpriseObservation,
  settleFloristDemand,
} from '../src/farmbench/engine/flower-enterprise.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
} from '../src/farmbench/engine/infrastructure-assets.ts';
import {
  createMarketState,
  marketPriceForLot,
} from '../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { diversificationToolEntries } from '../src/farmbench/tools/registry/diversification.ts';

// @lat: [[unit-root#Top-level tests#flower-demand]]
const bundle = await loadCatalogBundle();

function seededState(seed: string, supplyBunches: number): FarmState {
  const base = buildStartingState(bundle);
  const cap = floristDemandCapBunches(
    { ...base, runConfig: { ...base.runConfig, weatherSeed: seed } },
    'cut_flowers',
  );
  const cooled = buildFlowerCoolerStructure(base, { clock: base.clock });
  return {
    ...cooled,
    runConfig: { ...base.runConfig, weatherSeed: seed },
    market: createMarketState(),
    inventory: [
      ...cooled.inventory.filter((lot) => lot.productId !== 'cut_flowers'),
      {
        id: 'FL-DEMANDSUPPLY-GRADED',
        productId: 'cut_flowers',
        quantity: cap + supplyBunches,
        unit: FLOWER_SALE_UNIT,
        valueCents: 0,
        grade: 'florist_a',
        gradedAtYearIndex: base.clock.yearIndex,
        gradedAtDay: base.clock.day,
        gradedShelfLifeDays: 7,
        gradedSpoiled: false,
        storageStructureId: FLOWER_COOLER_BUILD_SPEC.id,
      },
    ],
  };
}

function invokeFlorist(state: FarmState, args: unknown) {
  const entry = diversificationToolEntries.find(
    (candidate) => candidate.tool.name === 'settle_florist_demand',
  );
  if (entry === undefined) throw new Error('missing settle_florist_demand');
  return entry.tool.invoke(state, args, { catalog: bundle });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('florist demand-capacity gate', () => {
  test('demand cap is bounded, deterministic, and seed-derived only', () => {
    const state = seededState('florist-a', 10);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const channel = floristDirectChannelTerms();
    expect(cap).toBeGreaterThanOrEqual(
      Math.round(
        channel.dailyCapacityUnits * FLORIST_DEMAND_MIN_SHARE_PER_ACRE,
      ),
    );
    expect(cap).toBeLessThanOrEqual(channel.dailyCapacityUnits);
    expect(cap).toBeGreaterThanOrEqual(FLORIST_DEMAND_MIN_BUNCHES);
    expect(floristDemandCapBunches(state, 'cut_flowers', 1)).not.toBe(cap);
    const other = { ...state, runConfig: { weatherSeed: 'florist-b' } };
    expect(floristDemandCapBunches(other, 'cut_flowers')).toBeGreaterThan(0);
    expect(floristDemandCapBunches(state, 'corn')).toBe(0);
    expect(flowerDemandHeadroom(state, 'corn')).toBeNull();
  });

  test('headroom is published in the flower enterprise observation', () => {
    const state = seededState('florist-a', 10);
    const headroom = flowerDemandHeadroom(state, 'cut_flowers');
    expect(headroom).not.toBeNull();
    const observed = flowerEnterpriseObservation(state);
    const cutFlowers = observed.byCrop.find(
      (budget) => budget.cropId === 'cut_flowers',
    );
    expect(cutFlowers?.demandCapBunches).toBe(headroom?.demandCapBunches);
    expect(cutFlowers?.headroomBunches).toBe(headroom?.headroomBunches);
    expect(cutFlowers?.settledBunches).toBe(0);
    expect(observed.demandCapBunches).toBe(
      observed.byCrop.reduce(
        (total, budget) => total + budget.demandCapBunches,
        0,
      ),
    );
    expect(observed.headroomBunches).toBe(
      observed.byCrop.reduce(
        (total, budget) => total + budget.headroomBunches,
        0,
      ),
    );
  });

  test('request above headroom is refused with CAPACITY_EXCEEDED and no mutation', () => {
    const state = seededState('florist-a', 10);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const result = settleFloristDemand(state, 'cut_flowers', cap + 1);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(result.state).toBe(state);
    const tool = invokeFlorist(state, {
      cropId: 'cut_flowers',
      quantity: cap + 1,
    });
    expect(tool.code).toBe('CAPACITY_EXCEEDED');
    expect(dataOf(tool)['enablingTool']).toBe(
      'manage_storage action=hold_flowers',
    );
    expect(tool.state).toBe(state);
  });

  test('settlement sells within cap, keeps unsold grade, and is once-keyed', () => {
    const state = seededState('florist-a', 100);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const unitPriceCents = marketPriceForLot(
      state.market ?? createMarketState(),
      {
        productId: 'cut_flowers',
        unit: FLOWER_SALE_UNIT,
      },
    );
    const standing = getBuyerStanding(state, 'florist_direct').score;
    const channelPriceCents = directSalePriceCents(
      unitPriceCents,
      18,
      standing,
    );
    const labourCents = directLabourCostCents(2, cap);
    const result = settleFloristDemand(state, 'cut_flowers', cap);
    expect(result.ok).toBe(true);
    expect(result.data.soldBunches).toBe(cap);
    // Selling the day's demand must not destroy the untouched lot's grade.
    expect(result.data.culledBunches).toBe(0);
    const leftover = result.state.inventory.find(
      (lot) => lot.id === 'FL-DEMANDSUPPLY-GRADED',
    );
    expect(leftover?.quantity).toBe(100);
    expect(leftover?.grade).toBe('florist_a');
    const observedHeadroom = flowerDemandHeadroom(result.state, 'cut_flowers');
    expect(observedHeadroom?.headroomBunches).toBe(0);
    const nextDay: FarmState = {
      ...result.state,
      clock: { ...result.state.clock, day: result.state.clock.day + 1 },
    };
    expect(
      flowerDemandHeadroom(nextDay, 'cut_flowers')?.headroomBunches,
    ).toBeGreaterThan(0);
    expect(result.data.priceCentsPerUnit).toBe(channelPriceCents);
    expect(result.data.labourCents).toBe(labourCents);
    expect(result.data.revenueCents).toBe(cap * channelPriceCents);
    const salePostings = result.state.ledger.postings.filter((posting) =>
      posting.memo.endsWith(': cut_flowers'),
    );
    expect(salePostings).toHaveLength(1);
    expect(
      salePostings[0]?.entries.some(
        (entry) =>
          entry.accountId === 'crop_sales' && entry.direction === 'credit',
      ),
    ).toBe(true);
    const labourPostings = result.state.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Direct-market labour: Direct florist buyer'),
    );
    expect(labourPostings).toHaveLength(1);
    const observed = flowerEnterpriseObservation(result.state);
    expect(observed.revenueCents).toBe(cap * channelPriceCents);
    expect(observed.labourCents).toBe(labourCents);
    const cutFlowers = observed.byCrop.find(
      (budget) => budget.cropId === 'cut_flowers',
    );
    expect(cutFlowers?.settledBunches).toBe(cap);
    expect(cutFlowers?.headroomBunches).toBe(0);
    const repeat = settleFloristDemand(result.state, 'cut_flowers', cap);
    expect(repeat.code).toBe('ALREADY_SETTLED');
    expect(repeat.state).toBe(result.state);
  });

  test('caller headroom and price arguments are ignored by the tool', () => {
    const state = seededState('florist-a', 10);
    const cap = floristDemandCapBunches(state, 'cut_flowers');
    const tool = invokeFlorist(state, {
      cropId: 'cut_flowers',
      headroomBunches: 9999,
      demandCapBunches: 9999,
      priceCents: 1,
    });
    expect(tool.code).toBe('OK');
    expect(dataOf(tool)['soldBunches']).toBe(cap);
    expect(dataOf(tool)['ignoredArgs']).toContain('headroomBunches');
    expect(dataOf(tool)['ignoredArgs']).toContain('priceCents');
  });
});
