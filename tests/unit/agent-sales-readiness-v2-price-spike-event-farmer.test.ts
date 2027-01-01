/**
 * Sales-readiness v2 price-spike farmer regressions: the event lifts the
 * book-value cap, clears at expiry, publishes its state on the read surfaces
 * and can be staged deterministically on a fixed seed.
 */
import { describe, expect, test } from 'bun:test';
import {
  isEventActive,
  marketEventDayForYear,
  priceSpikeMultiplierAtTick,
} from '../../src/farmbench/engine/events.ts';
import { createRun, endPhase } from '../../src/farmbench/engine/facade.ts';
import { settledLotPriceCents } from '../../src/farmbench/engine/market-sale-paths.ts';
import {
  applyMarketPriceMultiplier,
  createMarketState,
} from '../../src/farmbench/engine/markets.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const QUOTE_INPUT = {
  cropId: 'corn',
  lotId: 'L-BOOK-460',
  quantity: 1000,
  grade: 'US No. 1',
  valueCents: 460 * 1000,
  marketPriceCentsPerUnit: 605,
  basePriceCentsPerUnit: 460,
  counterpartyScore: 50,
  hasStateSignedBuyer: true,
} as const;

describe('event-aware book cap', () => {
  test('a price-spike multiplier lifts the capped quote to the market close', () => {
    const unspiked = settledLotPriceCents(QUOTE_INPUT);
    expect(unspiked.priceCentsPerUnit).toBe(460);
    expect(unspiked.bookCapped).toBe(true);

    const spiked = settledLotPriceCents({
      ...QUOTE_INPUT,
      eventPriceMultiplier: 1.32,
    });
    expect(spiked.priceCentsPerUnit).toBe(605);
    expect(spiked.bookCapped).toBe(false);
    expect(spiked.eventAdjusted).toBe(true);
  });
});

describe('expiry clears the stale spiked close', () => {
  test('applyMarketPriceMultiplier restores the unshocked close at multiplier 1', () => {
    const base = createMarketState({ corn: 460 });
    const spiked = applyMarketPriceMultiplier(base, 1.32);
    expect(spiked.pricesCents['corn']).toBe(607);
    const cleared = applyMarketPriceMultiplier(spiked, 1);
    expect(cleared.pricesCents['corn']).toBe(460);
  });

  test('a staged seed-1 spike resets to the base close after expiry', async () => {
    let run = await createRun({
      seed: '1',
      priceSpikeScenario: { startDay: 3 },
    });
    // Tick 0 -> tick 9 (day 3 afternoon): the morning tick has run and the
    // staged event is active.
    for (let index = 0; index < 9; index += 1) run = endPhase(run);
    expect(run.state.clock.ticks).toBe(9);
    expect(run.state.market?.spikeMultiplier).toBe(1.32);
    const baseCorn = run.state.market?.basePricesCents?.['corn'] ?? 0;
    const bumpedCorn = run.state.market?.pricesCents['corn'] ?? 0;
    expect(bumpedCorn).toBeGreaterThan(baseCorn);

    // Tick 16 (day 5 morning): the event window has expired and the morning
    // tick clears the overlay.
    for (let index = 0; index < 8; index += 1) run = endPhase(run);
    expect(run.state.clock.ticks).toBe(17);
    expect(run.state.market?.spikeMultiplier).toBe(1);
    expect(run.state.market?.pricesCents['corn']).toBe(
      run.state.market?.basePricesCents?.['corn'],
    );
  });
});

describe('price spike catalogue scheduling', () => {
  test('market events roll on a day-level annual draw at the morning phase', async () => {
    const dayA = marketEventDayForYear({
      seed: '1',
      eventId: 'price_spike',
      yearIndex: 0,
      annualProbability: 0.2,
    });
    const dayB = marketEventDayForYear({
      seed: '1',
      eventId: 'price_spike',
      yearIndex: 0,
      annualProbability: 0.2,
    });
    expect(dayA).toBe(dayB);
    expect(dayA).toBeGreaterThanOrEqual(0);
    expect(dayA).toBeLessThanOrEqual(365);
    const run = await createRun({ seed: '1' });
    const spike = run.catalog.events.events.find(
      (event) => event.id === 'price_spike',
    );
    if (spike === undefined)
      throw new Error('price_spike missing from catalog');
    expect(spike.duration_ticks).toBeGreaterThanOrEqual(8);
  });

  test('the published multiplier matches the live 1.32x low-severity spike', () => {
    const multiplier = priceSpikeMultiplierAtTick(
      [
        {
          id: 'EV-TEST',
          eventId: 'price_spike',
          name: 'Price spike',
          yearIndex: 0,
          day: 3,
          phase: 'morning',
          startTick: 8,
          expiresAtTick: 16,
          severity: 'low',
          affectedSystems: ['markets'],
        },
      ],
      10,
    );
    expect(multiplier).toBe(1.32);
    expect(priceSpikeMultiplierAtTick([], 10)).toBe(1);
  });
});

describe('read surfaces publish event state', () => {
  test('get_events returns { events, count } and accepts action=summary', async () => {
    const run = await createRun({
      seed: '1',
      priceSpikeScenario: { startDay: 3 },
    });
    let advanced = run;
    for (let index = 0; index < 9; index += 1) advanced = endPhase(advanced);
    const getEvents = findTool('get_events');
    if (getEvents === undefined) throw new Error('get_events missing');
    const listed = getEvents.invoke(
      advanced.state,
      {},
      {
        catalog: advanced.catalog,
        seed: advanced.seed,
      },
    );
    expect(listed.code).toBe('OK');
    const listData = listed.data as {
      events: { id: string }[];
      count: number;
    };
    expect(listData.count).toBe(listData.events.length);
    expect(
      listData.events.some((event) => event.id.includes('price_spike')),
    ).toBe(true);
    const summary = getEvents.invoke(
      advanced.state,
      { action: 'summary' },
      { catalog: advanced.catalog, seed: advanced.seed },
    );
    expect(summary.code).toBe('OK');
  });

  test('market prices, spot quote and observation expose event flags', async () => {
    const run = await createRun({
      seed: '1',
      priceSpikeScenario: { startDay: 3 },
    });
    let advanced = run;
    for (let index = 0; index < 9; index += 1) advanced = endPhase(advanced);
    const state = {
      ...advanced.state,
      inventory: [
        ...advanced.state.inventory,
        {
          id: 'L-TEST-SPIKE',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          grade: 'US No. 1',
          valueCents: 46_000,
        },
      ],
    };
    const context = { catalog: advanced.catalog, seed: advanced.seed };

    const marketPrices = findTool('get_market_prices');
    if (marketPrices === undefined)
      throw new Error('get_market_prices missing');
    const market = marketPrices.invoke(state, {}, context);
    expect(market.code).toBe('OK');
    const marketData = market.data as {
      eventAdjusted: boolean;
      closeAgeDays: number;
      basePricesCents?: Record<string, number>;
    };
    expect(marketData.eventAdjusted).toBe(true);
    expect(typeof marketData.closeAgeDays).toBe('number');
    expect(marketData.basePricesCents?.['corn']).toBeGreaterThan(0);

    const quoteTool = findTool('get_spot_quote');
    if (quoteTool === undefined) throw new Error('get_spot_quote missing');
    const quote = quoteTool.invoke(state, { lotId: 'L-TEST-SPIKE' }, context);
    expect(quote.code).toBe('OK');
    const quoteData = quote.data as {
      eventAdjusted: boolean;
      bookCapped: boolean;
      priceCentsPerUnit: number;
      marketPriceCentsPerUnit: number;
    };
    expect(quoteData.eventAdjusted).toBe(true);
    expect(quoteData.bookCapped).toBe(false);
    // The untraceable lot discount applies after the event-lifted cap, so the
    // payable clears the 460c book value and tracks the 602c spiked close.
    expect(quoteData.priceCentsPerUnit).toBeGreaterThan(460);
    expect(quoteData.priceCentsPerUnit).toBeLessThanOrEqual(
      quoteData.marketPriceCentsPerUnit,
    );

    const observation = findTool('get_observation');
    if (observation === undefined) throw new Error('get_observation missing');
    const observed = observation.invoke(state, {}, context);
    expect(observed.code).toBe('OK');
    const observedData = observed.data as {
      marketEvents?: {
        eventId: string;
        active: boolean;
        enablingTools: string[];
      }[];
      alerts?: { id: string; enablingTool?: string }[];
    };
    const marketEvent = observedData.marketEvents?.find(
      (event) => event.eventId === 'price_spike',
    );
    expect(marketEvent?.active).toBe(true);
    expect(marketEvent?.enablingTools).toContain('get_spot_quote');
    const eventAlert = observedData.alerts?.find((alert) =>
      alert.id.startsWith('event:'),
    );
    expect(eventAlert?.enablingTool).toBe('get_spot_quote');
  });

  test('the staged event is active during the evening sale window', async () => {
    const run = await createRun({
      seed: '1',
      priceSpikeScenario: { startDay: 3 },
    });
    let advanced = run;
    for (let index = 0; index < 10; index += 1) advanced = endPhase(advanced);
    // Day 3 evening is tick 10.
    expect(advanced.state.clock.ticks).toBe(10);
    expect(isEventActive(advanced.state.events, 'price_spike', 10)).toBe(true);
  });
});
