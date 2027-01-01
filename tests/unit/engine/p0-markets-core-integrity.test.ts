/** P0 market core integrity: engine quotes, real limit fills, term structure, option economics and spikes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { loadOptionsCatalog } from '../../../src/farmbench/catalog/options.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { EVENT_MAGNITUDE_CEILING } from '../../../src/farmbench/engine/events-breadth.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  advanceMarketRhythmNight,
  reportStepBps,
} from '../../../src/farmbench/engine/market-rhythm.ts';
import {
  createMarketSystem,
  futuresMarginAssetCents,
  markFuturesToMarket,
  markOptionsToMarket,
  postOptionMarginCalls,
  settleExpiredFutures,
  settleLimitOrdersNight,
} from '../../../src/farmbench/engine/market-system.ts';
import {
  createMarketState,
  DEFAULT_PRICE_PROFILES,
  FUTURES_INITIAL_MARGIN_RATE,
  FUTURES_MAINTENANCE_MARGIN_RATE,
  futuresMarkPriceCents,
  futuresQuoteCents,
  IGNORED_SALE_PRICE_ARGS,
  MARKET_BASE_PRICE_FALLBACK_PROVENANCE,
  marketPrice,
  marketPriceProvenance,
  spotQuoteForLot,
} from '../../../src/farmbench/engine/markets.ts';
import {
  openOptionPosition,
  optionMaintenanceMarginPct,
  optionMarginCallCents,
  optionPremiumCentsPerUnit,
  quoteOptionPremiumCents,
} from '../../../src/farmbench/engine/options.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  EventState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const SEED = 'p0-markets-core-integrity';

async function baseState(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function nightTick(state: FarmState, clock: SimClock = state.clock): FarmState {
  return createMarketSystem().run(state, {
    completedClock: clock,
    seed: SEED,
  }) as FarmState;
}

function grainLot(): FarmState['inventory'][number] {
  return {
    id: 'LOT-P0-CORN',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 400_000,
    grade: 'US No. 2',
  };
}

// @lat: [[events-markets#Markets and risks#Markets and prices]]
describe('P0 market core integrity', () => {
  test('report-day livestock targets are real quote keys and a step moves them', async () => {
    const state = await baseState();
    expect(state.market?.pricesCents['cattle']).toBeGreaterThan(0);
    expect(state.market?.pricesCents['hog']).toBeGreaterThan(0);
    expect(DEFAULT_PRICE_PROFILES['cattle']).toBeDefined();
    expect(DEFAULT_PRICE_PROFILES['hog']).toBeDefined();
    let seed = SEED;
    while (reportStepBps(seed, 'livestock_on_feed', 210, 140) === 0) {
      seed += 'x';
    }
    const optedIn: FarmState = {
      ...state,
      clock: { ...state.clock, day: 210 },
      extendedSystems: {
        ...state.extendedSystems,
        marketRhythm: { appliedReports: [] },
      },
    };
    const before = optedIn.market?.pricesCents['cattle'] ?? 0;
    const applied = advanceMarketRhythmNight(optedIn, optedIn.clock, seed);
    expect(applied.market?.pricesCents['cattle']).not.toBe(before);
    expect(
      applied.notices.some((notice) => notice.code === 'MARKET_REPORT'),
    ).toBe(true);
  });

  test('base-price provenance resolves to a registered crop row, else the fallback', () => {
    const sourced = createMarketState(
      { corn: 460 },
      {
        corn: {
          sourceId: 'crop-base-price-corn',
          sourceLabel: 'Catalog crop base price (provisional register)',
          confidence: 'low',
          citation: 'catalog/data/crops/corn.json#provenance.economics',
          provenanceRegistered: true,
        },
      },
    );
    expect(marketPriceProvenance(sourced, 'corn').sourceId).toBe(
      'crop-base-price-corn',
    );
    expect(marketPriceProvenance(sourced, 'corn').provenanceRegistered).toBe(
      true,
    );
    expect(marketPriceProvenance(sourced, 'wheat').sourceId).toBe(
      'crop-base-price-winter_wheat',
    );
    expect(marketPriceProvenance(sourced, 'hay')).toEqual(
      MARKET_BASE_PRICE_FALLBACK_PROVENANCE,
    );
    expect(DEFAULT_PRICE_PROFILES['corn']?.basePriceCents).toBe(460);
    expect(sourced.pricesCents['corn']).toBe(460);
    expect(IGNORED_SALE_PRICE_ARGS).toContain('priceCents');
  });

  test('caller prices are rejected or reported as ignored on sale and position tools', async () => {
    const run = await createRun({ seed: SEED });
    const context = { catalog: run.catalog, seed: run.seed };
    const sold = findTool('sell_spot')?.invoke(
      run.state,
      { crop: 'corn', quantity: 100, priceCents: 1 },
      context as never,
    );
    expect(sold?.code).toBe('INVALID_SALE');
    const opened = findTool('open_option')?.invoke(
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 5_000,
        strikeCentsPerUnit: 500,
        expiresDay: 320,
        underlyingPriceCents: 999_999,
        priceCents: 1,
      },
      context as never,
    );
    expect(opened?.code).toBe('OK');
    const openedData = opened?.data as Record<string, unknown> | undefined;
    expect(openedData?.['ignoredArgs']).toContain('underlyingPriceCents');
    expect(openedData?.['priceSource']).toBe('engine_close');
    expect(openedData?.['underlyingPriceCents']).toBe(
      marketPrice(run.state.market ?? createMarketState(), 'corn'),
    );
  });

  test('option premium includes intrinsic and time value without losing the catalog floor', async () => {
    const catalog = await loadOptionsCatalog();
    const contract = catalog.contracts.find(
      (candidate) => candidate.id === 'opt-corn-call-dec',
    );
    if (contract === undefined) throw new TypeError('missing corn call');
    expect(optionPremiumCentsPerUnit(contract, 500)).toBe(20);
    const outOfTheMoney = quoteOptionPremiumCents({
      contract,
      strikeCentsPerUnit: 500,
      underlyingPriceCents: 460,
      daysRemaining: 300,
    });
    const deepInTheMoney = quoteOptionPremiumCents({
      contract,
      strikeCentsPerUnit: 500,
      underlyingPriceCents: 700,
      daysRemaining: 300,
    });
    const nearExpiry = quoteOptionPremiumCents({
      contract,
      strikeCentsPerUnit: 500,
      underlyingPriceCents: 700,
      daysRemaining: 2,
    });
    expect(deepInTheMoney).toBeGreaterThan(outOfTheMoney);
    expect(nearExpiry).toBeLessThan(deepInTheMoney);
    expect(outOfTheMoney).toBeGreaterThanOrEqual(20);
  });

  test('nightly option marks persist and short margin calls post real cash', async () => {
    const catalog = await loadOptionsCatalog();
    const contract = catalog.contracts.find(
      (candidate) => candidate.id === 'opt-corn-call-dec',
    );
    if (contract === undefined) throw new TypeError('missing corn call');
    const run = await createRun({ seed: SEED });
    const underlying = marketPrice(
      run.state.market ?? createMarketState(),
      'corn',
    );
    const short = openOptionPosition({
      id: 'OPT-P0-SHORT',
      contract,
      side: 'short',
      quantity: 1_000,
      strikeCentsPerUnit: 500,
      openedYearIndex: 0,
      openedDay: 1,
      expiresYearIndex: 0,
      expiresDay: 320,
      underlyingPriceCents: underlying,
    });
    const due = optionMarginCallCents({
      position: short,
      underlyingPriceCents: underlying,
      maintenancePct: optionMaintenanceMarginPct(),
    });
    expect(due).toBeGreaterThan(0);
    const seeded: FarmState = {
      ...run.state,
      options: { positions: [short] },
    };
    const marked = markOptionsToMarket(seeded, seeded.clock);
    expect(marked.options?.positions?.[0]?.markDay).toBe(seeded.clock.day);
    expect(marked.options?.positions?.[0]?.markValueCents).toBeTypeOf('number');
    const called = postOptionMarginCalls(marked, seeded.clock);
    expect(
      called.notices.some((notice) => notice.code === 'OPTION_MARGIN_CALL'),
    ).toBe(true);
    expect(called.options?.positions?.[0]?.marginCents).toBeGreaterThan(
      short.marginCents ?? 0,
    );
    expect(called.finance.cashCents).toBeLessThan(marked.finance.cashCents);
    assertLedgerBalanced(called.ledger);
  });

  test('futures expiry drives the quote, converges at expiry and margin calls are reachable', async () => {
    const market = createMarketState({ corn: 500 });
    const near = futuresQuoteCents(market, 'corn', 60, 1);
    const far = futuresQuoteCents(market, 'corn', 300, 1);
    expect(far).not.toBe(near);
    expect(FUTURES_MAINTENANCE_MARGIN_RATE).toBeLessThan(
      FUTURES_INITIAL_MARGIN_RATE,
    );
    const position = {
      id: 'FUT-P0',
      crop: 'corn',
      expiryDay: 1,
      expiryYearIndex: 0,
      quantityBu: 1_000,
      side: 'short' as const,
      entryPriceCents: near,
      marginCents: 4_000,
    };
    expect(futuresMarkPriceCents(market, position, 0, 1)).toBe(
      marketPrice(market, 'corn'),
    );
    const run = await createRun({ seed: SEED });
    const open: FarmState = {
      ...run.state,
      market: {
        ...market,
        positions: [{ ...position, expiryDay: 320, expiryYearIndex: 0 }],
      },
    };
    const marked = markFuturesToMarket(open, { ...open.clock, day: 100 });
    expect(marked.market?.positions?.[0]?.markCents).toBeGreaterThan(0);
    expect(futuresMarginAssetCents(run.state)).toBeGreaterThanOrEqual(0);
    const expiring: FarmState = {
      ...run.state,
      market: { ...market, positions: [position] },
    };
    const settled = settleExpiredFutures(expiring, {
      ...expiring.clock,
      day: 1,
    });
    expect(settled.market?.positions?.length).toBe(0);
    expect(
      settled.notices.some(
        (notice) => notice.code === 'FUTURES_EXPIRY_SETTLED',
      ),
    ).toBe(true);
    assertLedgerBalanced(settled.ledger);
  });

  test('resting limit orders fill at the engine close and unfilled orders expire', async () => {
    const run = await createRun({ seed: SEED });
    const lot = grainLot();
    const base: FarmState = {
      ...run.state,
      inventory: [lot, ...run.state.inventory],
    };
    const quote = spotQuoteForLot(base, lot.id).priceCentsPerUnit;
    const resting: FarmState = {
      ...base,
      scheduled: [
        ...base.scheduled,
        {
          id: 'SCHED-P0-FILL',
          dueDay: 365,
          kind: 'limit_order',
          amountCents: 1,
          productId: 'corn',
          quantity: lot.quantity,
          inventoryLotId: lot.id,
        },
      ],
    };
    const filled = settleLimitOrdersNight(resting, resting.clock);
    expect(
      filled.notices.some((notice) => notice.code === 'LIMIT_ORDER_FILLED'),
    ).toBe(true);
    expect(filled.scheduled.some((item) => item.id === 'SCHED-P0-FILL')).toBe(
      false,
    );
    expect(filled.finance.cashCents).toBeGreaterThan(resting.finance.cashCents);
    // A Night limit fill charges the same friction authority as the spot
    // tool, so cash rises by the gross less fee and slippage (no fake spread).
    const grossCents = Math.round(lot.quantity * quote);
    const cashDelta = filled.finance.cashCents - resting.finance.cashCents;
    expect(cashDelta).toBeGreaterThan(0);
    expect(cashDelta).toBeLessThanOrEqual(grossCents);
    expect(
      filled.ledger.postings.some((posting) =>
        posting.memo.startsWith('Limit order friction:'),
      ),
    ).toBe(true);
    assertLedgerBalanced(filled.ledger);
    // A partial fill keeps the unfilled remainder resting instead of deleting
    // the order (the lot can only cover part of the requested quantity).
    const partialResting: FarmState = {
      ...base,
      scheduled: [
        ...base.scheduled,
        {
          id: 'SCHED-P0-PARTIAL',
          dueDay: 365,
          kind: 'limit_order',
          amountCents: 1,
          productId: 'corn',
          quantity: lot.quantity + 1_000,
          inventoryLotId: lot.id,
        },
      ],
    };
    const partial = settleLimitOrdersNight(
      partialResting,
      partialResting.clock,
    );
    const remainder = partial.scheduled.find(
      (item) => item.id === 'SCHED-P0-PARTIAL',
    );
    expect(remainder?.quantity).toBe(1_000);
    const unfilled: FarmState = {
      ...base,
      scheduled: [
        ...base.scheduled,
        {
          id: 'SCHED-P0-EXPIRE',
          dueDay: base.clock.day,
          kind: 'limit_order',
          amountCents: quote + 1_000_000,
          productId: 'corn',
          inventoryLotId: lot.id,
        },
      ],
    };
    const expired = settleLimitOrdersNight(unfilled, unfilled.clock);
    expect(
      expired.notices.some((notice) => notice.code === 'LIMIT_ORDER_EXPIRED'),
    ).toBe(true);
    expect(
      expired.scheduled.some((item) => item.id === 'SCHED-P0-EXPIRE'),
    ).toBe(false);
    expect(expired.finance.cashCents).toBe(unfilled.finance.cashCents);
  });

  test('price spikes bump the close in every phase, scale with severity and respect the ceiling', async () => {
    const run = await createRun({ seed: SEED });
    const base = run.state;
    const event: EventState = {
      id: 'EVENT-P0-SPIKE',
      eventId: 'price_spike',
      name: 'Price spike',
      day: base.clock.day,
      yearIndex: base.clock.yearIndex,
      phase: 'morning',
      startTick: 0,
      expiresAtTick: 1_000,
      severity: 'high',
      affectedSystems: ['markets'],
    };
    const withEvent: FarmState = {
      ...base,
      events: [...(base.events ?? []), event],
    };
    const baseline = marketPrice(base.market ?? createMarketState(), 'corn');
    for (const phase of ['morning', 'afternoon', 'evening', 'night'] as const) {
      const bumped = nightTick(withEvent, {
        ...base.clock,
        phase,
        ticks: 10,
      });
      expect(
        marketPrice(bumped.market ?? createMarketState(), 'corn'),
      ).toBeGreaterThan(baseline);
      expect(bumped.market?.spikeMultiplier ?? 1).toBeLessThanOrEqual(
        EVENT_MAGNITUDE_CEILING,
      );
    }
    const low = nightTick(
      { ...withEvent, events: [{ ...event, severity: 'low' }] },
      { ...base.clock, phase: 'morning', ticks: 10 },
    );
    const high = nightTick(withEvent, {
      ...base.clock,
      phase: 'morning',
      ticks: 10,
    });
    expect(high.market?.spikeMultiplier ?? 1).toBeGreaterThan(
      low.market?.spikeMultiplier ?? 1,
    );
  });
});
