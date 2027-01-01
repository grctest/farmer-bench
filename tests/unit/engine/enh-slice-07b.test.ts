/**
 * Slice 07b: fallback base-price table, ignored lot-value aliases, forward
 * contract term echo, report-rhythm persistence and processor standing scale.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  getBuyerStanding,
  resolveBuyerStandingKey,
} from '../../../src/farmbench/engine/buyer-standing.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  advanceMarketRhythmNight,
  enableMarketRhythm,
  reportStepBps,
} from '../../../src/farmbench/engine/market-rhythm.ts';
import {
  DEFAULT_PRICE_PROFILES,
  IGNORED_SALE_PRICE_ARGS,
  marketPrice,
  stepMarketPrices,
} from '../../../src/farmbench/engine/markets.ts';
import { processorReputationKey } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-07b]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-07b';
/** Mirrors `DAILY_MEAN_REVERSION` in engine/markets.ts. */
const DAILY_MEAN_REVERSION = 0.12;

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withCornLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-07B-CORN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 500_000,
        storageStructureId: 'elevator',
      },
    ],
  };
}

describe('fallback base prices mirror the catalog and seasonal profiles', () => {
  test('every profile carries a positive catalog-backed base price', () => {
    const profileKeys = Object.keys(DEFAULT_PRICE_PROFILES).sort();
    expect(profileKeys).toContain('corn');
    for (const profile of Object.values(DEFAULT_PRICE_PROFILES)) {
      expect(profile.basePriceCents).toBeGreaterThan(0);
    }
  });

  test('the grain fallback prices match the shipped catalog, not stale literals', () => {
    expect(DEFAULT_PRICE_PROFILES['corn']?.basePriceCents).toBe(460);
    expect(DEFAULT_PRICE_PROFILES['soybean']?.basePriceCents).toBe(1150);
    expect(DEFAULT_PRICE_PROFILES['wheat']?.basePriceCents).toBe(600);
    expect(DEFAULT_PRICE_PROFILES['oats']?.basePriceCents).toBe(400);
    expect(DEFAULT_PRICE_PROFILES['barley']?.basePriceCents).toBe(450);
  });
});

describe('caller lot-value aliases are disclosed', () => {
  test('the shared alias set covers every lot-value spelling', () => {
    for (const key of ['valueCents', 'value_cents', 'lotValueCents']) {
      expect(IGNORED_SALE_PRICE_ARGS).toContain(key);
    }
  });

  test('sell_spot rejects a caller valueCents instead of dropping it silently', () => {
    const result = invoke('sell_spot', withCornLot(base()), {
      crop: 'corn',
      lotId: 'L-07B-CORN',
      quantity: 100,
      valueCents: 9_999_999,
    });
    expect(result.code).toBe('INVALID_SALE');
    const data = dataOf(result);
    expect(data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(data['ignoredArgs']).toContain('valueCents');
  });

  test('a sale without a price alias still settles', () => {
    const result = invoke('sell_spot', withCornLot(base()), {
      crop: 'corn',
      lotId: 'L-07B-CORN',
      quantity: 100,
    });
    expect(result.code).toBe('OK');
  });
});

describe('forward contract ignored terms are echoed', () => {
  const contract = (
    overrides: Record<string, unknown>,
  ): Record<string, unknown> => ({
    crop: 'corn',
    qty: 10,
    buyer: 'spot_elevator',
    deliveryDay: 300,
    ...overrides,
  });

  test('a floor on a plain forward is reported', () => {
    const result = invoke(
      'sign_marketing_contract',
      base(),
      contract({ type: 'forward', floorPriceCentsPerUnit: 600 }),
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toContain('floorPriceCentsPerUnit');
  });

  test('a basis on a plain forward is reported', () => {
    const result = invoke(
      'sign_marketing_contract',
      base(),
      contract({ type: 'forward', basisCentsPerUnit: 10 }),
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toContain('basisCentsPerUnit');
  });

  test('an in-band min-price floor is applied with no ignoredArgs', () => {
    const state = base();
    const spot =
      state.market === undefined ? 0 : marketPrice(state.market, 'corn');
    const result = invoke(
      'sign_marketing_contract',
      state,
      contract({ type: 'min_price', floorPriceCentsPerUnit: spot }),
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toBeUndefined();
    expect(dataOf(result)['appliedFloorCentsPerUnit']).toBe(spot);
  });
});

function seedWithReportStep(): { seed: string; bps: number } {
  for (let index = 0; index < 200; index += 1) {
    const seed = `enh-slice-07b-${index}`;
    const bps = reportStepBps(seed, 'supply_demand', 300);
    // A large step keeps the next-close comparison clear of cent rounding.
    if (Math.abs(bps) >= 50) return { seed, bps };
  }
  throw new Error('no seed produced a non-zero report step');
}

describe('market reports persist their step', () => {
  test('a report day moves the unshocked base, not only the close', () => {
    const { seed, bps } = seedWithReportStep();
    const state = base();
    const market = state.market;
    if (market === undefined) throw new Error('missing market');
    const optedIn = enableMarketRhythm({
      ...state,
      clock: { ...state.clock, day: 300, yearIndex: 0 },
    });
    const after = advanceMarketRhythmNight(optedIn, optedIn.clock, seed);
    const reportedMarket = after.market;
    if (reportedMarket === undefined)
      throw new Error('missing reported market');
    expect(
      after.extendedSystems?.marketRhythm?.appliedReportBps?.[
        'supply_demand@0'
      ],
    ).toBe(bps);
    const priceBefore = market.pricesCents['corn'] ?? 0;
    const baseBefore = market.basePricesCents?.['corn'] ?? priceBefore;
    expect(after.market?.pricesCents['corn']).toBe(
      Math.max(1, Math.round(priceBefore * (1 + bps / 10_000))),
    );
    expect(after.market?.basePricesCents?.['corn']).toBe(
      Math.max(1, Math.round(baseBefore * (1 + bps / 10_000))),
    );
    // The next evening close must retain the (mean-reverting) step instead of
    // discarding it: both runs share seed, day and crops, so the only
    // difference is the persisted base.
    const actualNext = stepMarketPrices(
      reportedMarket,
      seed,
      251,
      'evening',
      0,
    );
    const counterfactualNext = stepMarketPrices(
      market,
      seed,
      251,
      'evening',
      0,
    );
    const actual = actualNext.pricesCents['corn'] ?? 0;
    const counterfactual = counterfactualNext.pricesCents['corn'] ?? 0;
    expect(actual).not.toBe(counterfactual);
    expect(actual / counterfactual).toBeCloseTo(
      (1 + bps / 10_000) ** (1 - DAILY_MEAN_REVERSION),
      2,
    );
  });

  test('reportStepBps defaults to the published report band', () => {
    const bps = reportStepBps(SEED, 'planting_intentions', 90);
    expect(Math.abs(bps)).toBeLessThanOrEqual(90);
    expect(bps).toBe(reportStepBps(SEED, 'planting_intentions', 90, 90));
  });

  test('an unknown report without a band is rejected', () => {
    expect(() => reportStepBps(SEED, 'not_a_report', 10)).toThrow(RangeError);
  });

  test('an explicit band still wins', () => {
    expect(
      Math.abs(reportStepBps(SEED, 'planting_intentions', 90, 5)),
    ).toBeLessThanOrEqual(5);
  });
});

describe('processor standing delta is one scale', () => {
  test('the published delta uses blended standing on both sides', () => {
    const state = base();
    const processorId = catalog.markets.processors?.[0]?.id;
    const toolKey = processorReputationKey(processorId);
    const standingKey = resolveBuyerStandingKey(state, toolKey);
    const withStanding: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          contracts: state.extendedSystems?.marketSalePaths?.contracts ?? 0,
          ...state.extendedSystems?.marketSalePaths,
          counterpartyStanding: {
            ...(state.extendedSystems?.marketSalePaths?.counterpartyStanding ??
              {}),
            [standingKey]: 90,
          },
        },
      },
    };
    const result = invoke('send_to_processing', withStanding, {
      species: 'layer',
      headCount: 2,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const before = getBuyerStanding(withStanding, standingKey).score;
    const after = getBuyerStanding(result.state, standingKey).score;
    expect(data['processorStandingScoreBefore']).toBe(before);
    expect(data['processorStandingScoreAfter']).toBe(after);
    expect(data['processorStandingDelta']).toBe(after - before);
  });

  test('the delivery posting lists each ledger account once and balances', () => {
    const result = invoke('send_to_processing', base(), {
      species: 'layer',
      headCount: 2,
    });
    expect(result.code).toBe('OK');
    assertLedgerBalanced(result.state.ledger);
    const delivery = result.state.ledger.postings.find((posting) =>
      posting.memo.startsWith('Processor delivery'),
    );
    expect(delivery).toBeDefined();
    const accounts = (delivery?.entries ?? []).map((entry) => entry.accountId);
    expect(new Set(accounts).size).toBe(accounts.length);
  });
});
