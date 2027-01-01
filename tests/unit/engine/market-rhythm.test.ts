/** Market rhythm: report days, cash-bid cadence and weight classes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceMarketRhythmNight,
  cashBidCents,
  enableMarketRhythm,
  MARKET_REPORTS,
  marketRhythmAlerts,
  reportStepBps,
  weightClassAdvice,
} from '../../../src/farmbench/engine/market-rhythm.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const SEED = 'market-rhythm-tests';

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[events-markets#Market report rhythm]]
// @lat: [[unit-engine#Market report rhythm]]
describe('market report rhythm', () => {
  test('report steps are seeded and bounded', () => {
    expect(reportStepBps(SEED, 'supply_demand', 300)).toBe(
      reportStepBps(SEED, 'supply_demand', 300),
    );
    expect(
      Math.abs(reportStepBps(SEED, 'supply_demand', 300)),
    ).toBeLessThanOrEqual(200);
  });

  test('report day moves prices once and is idempotent', async () => {
    const state = await base();
    const before = { ...(state.market?.pricesCents ?? {}) };
    const onDay = {
      ...state,
      clock: clockOn(state.clock.yearIndex, 300, state.clock.phase),
    };
    const optedIn = {
      ...onDay,
      extendedSystems: {
        ...onDay.extendedSystems,
        marketRhythm: { appliedReports: [] },
      },
    };
    const applied = advanceMarketRhythmNight(optedIn, optedIn.clock, SEED);
    expect(applied.market?.pricesCents).not.toEqual(before);
    expect(applied.extendedSystems?.marketRhythm?.appliedReports).toContain(
      'supply_demand@0',
    );
    const nextYear = {
      ...applied,
      clock: clockOn(1, 300, applied.clock.phase),
    };
    const againNextYear = advanceMarketRhythmNight(
      nextYear,
      nextYear.clock,
      SEED,
    );
    expect(
      againNextYear.extendedSystems?.marketRhythm?.appliedReports,
    ).toContain('supply_demand@1');
    const again = advanceMarketRhythmNight(applied, applied.clock, SEED);
    expect(again.market?.pricesCents).toEqual(applied.market?.pricesCents);
    expect(() => assertStateInvariants(applied)).not.toThrow();
  });

  test('cash bids are noisy but bounded at or below the spot price', async () => {
    const state = await base();
    const spot = state.market?.pricesCents['corn'] ?? 0;
    expect(spot).toBeGreaterThan(0);
    const bid = cashBidCents(state, 'corn', SEED);
    expect(bid).toBeGreaterThan(0);
    expect(bid ?? 0).toBeLessThanOrEqual(spot);
    expect(bid ?? 0).toBeGreaterThanOrEqual(Math.round(spot * 0.98) - 1);
  });

  test('a cash bid is phase-stable within a day and changes with the year', async () => {
    // A 1,000c base sits above the clamp so the yearly draw is observable.
    const state = await base();
    const clock = state.clock;
    const bid = (yearIndex: number, phase: typeof clock.phase) =>
      cashBidCents(
        { ...state, clock: { ...clock, yearIndex, phase } },
        'corn',
        SEED,
        1_000,
      );
    const yearly = [0, 1, 2, 3].map((yearIndex) =>
      bid(yearIndex, clock.phase),
    );
    expect(new Set(yearly).size).toBeGreaterThan(1);
    expect(bid(clock.yearIndex, 'morning')).toBe(
      bid(clock.yearIndex, 'night'),
    );
  });

  test('species-only weight advice refuses a missing weight', async () => {
    const run = await createRun({ seed: 'market-weight-missing' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'manage_markets', {
      action: 'weight',
      species: 'cattle',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(missing.data).toMatchObject({
      reason: 'weightKg is required when no herd is selected',
    });
    const assessed = await invokeTool(session, 'manage_markets', {
      action: 'weight',
      species: 'cattle',
      weightKg: 650,
    });
    expect(assessed.code).toBe('OK');
    expect((assessed.data as { advice?: string }).advice).toBe('sell');
  });

  test('sell advice publishes a quantity, limit and gross-proceeds recommendation', async () => {
    const run = await createRun({ seed: 'market-weight-recommendation' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const state = {
      ...run.state,
      livestock: [
        { ...herd, speciesId: 'feedlot', avgWeightKg: 900, head: 10 },
      ],
    };
    const session = createSession({ ...run, state });
    const assessed = await invokeTool(session, 'manage_markets', {
      action: 'weight',
      herdId: herd.id,
    });
    expect(assessed.code).toBe('OK');
    const data = assessed.data as {
      advice?: string;
      recommendation?: {
        headCount: number;
        priceCentsPerHead: number;
        grossProceedsCents: number;
        outlet?: string;
      };
      quotes?: {
        cull?: { priceCentsPerHead: number; grossProceedsCents: number };
        processing?: {
          priceCentsPerHead: number;
          grossProceedsCents: number;
        };
      };
    };
    expect(data.advice).toBe('sell');
    expect(data.recommendation?.headCount).toBe(10);
    expect(
      Math.abs(
        (data.recommendation?.grossProceedsCents ?? 0) -
          (data.recommendation?.priceCentsPerHead ?? 0) * 10,
      ),
    ).toBeLessThanOrEqual(10);
    // Both outlets publish their own quote instead of pricing processing at
    // the cull quote.
    expect(data.quotes?.cull?.priceCentsPerHead).toBeGreaterThan(0);
    expect(data.quotes?.processing?.grossProceedsCents).toBeGreaterThan(0);
    expect(data.quotes?.processing?.priceCentsPerHead).not.toBe(
      data.quotes?.cull?.priceCentsPerHead,
    );
  });

  test('weight classes give coherent advice', () => {
    expect(weightClassAdvice(300, 'cattle').advice).toBe('wait');
    expect(weightClassAdvice(500, 'cattle').advice).toBe('finish');
    expect(weightClassAdvice(650, 'cattle').cls).toBe('target');
    expect(weightClassAdvice(650, 'cattle').advice).toBe('sell');
    expect(weightClassAdvice(900, 'cattle').cls).toBe('heavy');
  });

  test('lot-bound bids report the sale quote, unit, spread and enabling tool', async () => {
    const run = await createRun({ seed: 'market-bid-lot' });
    const lotId = 'L-RHYTHM-CORN';
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const quote = await invokeTool(session, 'get_spot_quote', { lotId });
    const bid = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      lotId,
    });

    expect(quote.code).toBe('OK');
    expect(bid.code).toBe('OK');
    const quoteData = quote.data as Record<string, unknown>;
    const bidData = bid.data as Record<string, unknown>;
    expect(bidData).toMatchObject({
      lotId,
      crop: 'corn',
      unit: 'bu',
      spotQuoteCentsPerUnit: quoteData['priceCentsPerUnit'],
      bidBasis: 'lot-quote',
      enablingTool: 'sell_spot',
    });
    expect(bidData['spreadCentsPerUnit']).toBe(
      Number(bidData['bidCents']) - Number(quoteData['priceCentsPerUnit']),
    );

    // The unbound form carries the same comparison fields, with the market
    // close as its reference quote.
    const unbound = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      crop: 'corn',
    });
    expect(unbound.code).toBe('OK');
    const unboundData = unbound.data as Record<string, unknown>;
    expect(unboundData['spotQuoteCentsPerUnit']).toBe(
      session.run.state.market?.pricesCents['corn'],
    );
    expect(unboundData['spreadCentsPerUnit']).toBe(
      Number(unboundData['bidCents']) -
        Number(unboundData['spotQuoteCentsPerUnit']),
    );

    const wrongCrop = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      lotId,
      crop: 'soybean',
    });
    expect(wrongCrop.code).toBe('VALIDATION_ERROR');
  });

  test('lot-bound bids reject ornamental lots through the shared unit gate', async () => {
    const run = await createRun({ seed: 'market-bid-flower' });
    const lotId = 'L-RHYTHM-FLOWERS';
    const state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'cut_flowers',
          quantity: 50,
          unit: 'bunch',
          valueCents: 10_000,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const quote = await invokeTool(session, 'get_spot_quote', { lotId });
    const bid = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      lotId,
    });
    const cropBid = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      crop: 'cut_flowers',
    });

    expect(quote.code).not.toBe('OK');
    expect(bid.code).toBe(quote.code);
    expect(cropBid.code).toBe(bid.code);
  });

  test('unbound cash bids reject missing or unknown crops', async () => {
    const run = await createRun({ seed: 'market-bid-invalid-crop' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'manage_markets', {
      action: 'bid',
    });
    const unknown = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      crop: 'not_a_crop',
    });

    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(unknown.code).toBe('UNKNOWN_CROP');
  });

  test('herd-bound weight advice uses persisted species and weight', async () => {
    const run = await createRun({ seed: 'market-weight-herd' });
    const herdId = 'H-RHYTHM-CATTLE';
    const state = {
      ...run.state,
      livestock: [
        ...run.state.livestock,
        {
          id: herdId,
          speciesId: 'beef_cow_calf',
          head: 12,
          valueCents: 500_000,
          avgWeightKg: 650,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'manage_markets', {
      action: 'weight',
      herdId,
      weightKg: 300,
    });

    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      herdId,
      weightSource: 'herd-state',
      species: 'cattle',
      weightKg: 650,
      cls: 'target',
      advice: 'sell',
      enablingTool: 'send_to_processing',
    });
  });

  test('alerts feed observation and tools are reachable', async () => {
    const plain = await base();
    expect(marketRhythmAlerts(plain)).toHaveLength(0);
    const state = {
      ...enableMarketRhythm(plain),
      clock: clockOn(plain.clock.yearIndex, 295, plain.clock.phase),
    };
    expect(marketRhythmAlerts(state).length).toBeGreaterThan(0);
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('marketrhythm:'),
      ),
    ).toBe(true);
    const run = await createRun({ seed: 'market-tools' });
    const session = createSession(run);
    const calendar = await invokeTool(session, 'manage_markets', {
      action: 'calendar',
    });
    expect(calendar.code).toBe('OK');
    const calendarData = calendar.data as {
      enabled: boolean;
      appliedReports: readonly string[];
      nextReport?: { id: string; day: number; daysUntil: number };
    };
    expect(calendarData.enabled).toBe(true);
    expect(calendarData.appliedReports).toEqual([]);
    expect(calendarData.nextReport?.daysUntil).toBeGreaterThanOrEqual(0);
  });

  test('a report reprices the market without rewriting the day close', async () => {
    const run = await createRun({ seed: 'market-rhythm-report-close' });
    const rhythm = enableMarketRhythm(run.state);
    const report = MARKET_REPORTS[0];
    if (report === undefined) throw new TypeError('no report');
    const clock = clockOn(rhythm.clock.yearIndex, report.day, 'night');
    const before = { ...(rhythm.market?.pricesCents ?? {}) };
    const crop = report.crops[0];
    if (crop === undefined) throw new TypeError('no crop');
    const key = crop as keyof typeof before;
    const after = advanceMarketRhythmNight({ ...rhythm, clock }, clock, SEED);
    // The persistent repricing applies...
    const bps = reportStepBps(SEED, report.id, clock.day, report.bandBps);
    expect(after.market?.pricesCents[key]).toBe(
      Math.max(1, Math.round((before[key] as number) * (1 + bps / 10_000))),
    );
    // ...but the recorded close for the day is still the pre-report one.
    const row = after.market?.closeHistory?.find(
      (record) =>
        record.yearIndex === clock.yearIndex && record.day === clock.day,
    );
    expect(row?.pricesCents).toEqual(before);
  });

  test('a persisted cash bid signalRef resolves through sell_spot', async () => {
    const run = await createRun({ seed: 'market-bid-signal' });
    const lotId = 'L-RHYTHM-BID-SIGNAL';
    const state = {
      ...run.state,
      clock: clockOn(run.state.clock.yearIndex, 1, 'evening'),
      inventory: [
        ...run.state.inventory,
        {
          id: lotId,
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          storageStructureId: 'elevator',
        },
      ],
    };
    const session = createSession({ ...run, state });
    const bid = await invokeTool(session, 'manage_markets', {
      action: 'bid',
      lotId,
    });
    expect(bid.code).toBe('OK');
    const bidData = bid.data as {
      signalRef?: string;
      signalPersisted?: boolean;
      settlementBasis?: string;
      bidCents?: number;
      spotQuoteCentsPerUnit?: number;
    };
    expect(bidData.signalPersisted).toBe(true);
    expect(bidData.settlementBasis).toBe('spotQuote');
    expect(bidData.signalRef).toBeDefined();
    expect(bidData.bidCents ?? 0).toBeLessThanOrEqual(
      bidData.spotQuoteCentsPerUnit ?? 0,
    );
    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId,
      quantity: 10,
      signalRef: bidData.signalRef,
    });
    expect(sold.code).toBe('OK');
    const soldData = sold.data as Record<string, unknown>;
    expect(soldData['advicePriceMultiplier']).toBeDefined();
    expect(String(soldData['signalRef'] ?? bidData.signalRef)).toBe(
      bidData.signalRef,
    );
  });

  test('species-only weight advice is ungrounded and names no outlet', async () => {
    const run = await createRun({ seed: 'market-weight-grounded' });
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_markets', {
      action: 'weight',
      species: 'cattle',
      weightKg: 700,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['advice']).toBe('sell');
    expect(data['grounded']).toBe(false);
    expect(data['enablingTool']).toBeUndefined();
    expect(data['outlets']).toBeUndefined();
    expect(data['recommendation']).toBeUndefined();
  });

  test('observation surfaces cash bids, herd weight advice and rhythm status', async () => {
    const run = await createRun({ seed: 'market-signals-observation' });
    const lotId = 'L-OBS-RHYTHM-CORN';
    const herdId = 'H-OBS-RHYTHM-CATTLE';
    const lot = {
      id: lotId,
      productId: 'corn',
      quantity: 50,
      unit: 'bu',
      valueCents: 25_000,
    };
    const state = {
      ...run.state,
      inventory: [...run.state.inventory, lot],
      livestock: [
        ...run.state.livestock,
        {
          id: herdId,
          speciesId: 'feedlot',
          head: 5,
          valueCents: 100_000,
          avgWeightKg: 700,
        },
      ],
    };
    const observation = buildObservation(state);
    const row = observation.sales?.saleableLots?.find(
      (candidate) => candidate.lotId === lotId,
    );
    expect(row?.cashBidCents).toBeDefined();
    expect(row?.cashBidCents ?? 0).toBeLessThanOrEqual(
      row?.spotQuoteCentsPerUnit ?? 0,
    );
    expect(row?.cashBidEnablingTool).toBe('manage_markets');
    const herd = observation.herds.find(
      (candidate) => candidate.id === herdId,
    );
    expect(herd?.weightAdvice?.advice).toBe('sell');
    expect(herd?.weightAdvice?.enablingTool).toBe('manage_markets');
    expect(observation.marketRhythmStatus?.source).toBe('persisted-state');
  });

  test('manage_markets publishes a closed provider schema with all four actions', () => {
    const tool = findTool('manage_markets');
    const properties = (tool?.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    const action = properties['action'] as { enum?: readonly string[] };
    expect(action.enum).toEqual(['enable', 'calendar', 'bid', 'weight']);
    for (const key of ['lotId', 'herdId', 'weightKg', 'species', 'crop']) {
      expect(properties[key]).toBeDefined();
    }
  });

  test('a limit order without expiresDay rests seven days and warns only on same-day', async () => {
    const run = await createRun({ seed: 'market-limit-expiry-default' });
    const session = createSession(run);
    const lotId = 'L-RHYTHM-LIMIT';
    const state = {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        {
          id: lotId,
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
        },
      ],
    };
    const withLot = createSession({ ...run, state });
    const defaulted = await invokeTool(withLot, 'place_limit_order', {
      inventoryLotId: lotId,
      quantity: 10,
      priceCents: 100,
    });
    expect(defaulted.code).toBe('OK');
    const defaultData = defaulted.data as {
      dueDay?: number;
      warning?: string;
    };
    expect(defaultData.dueDay).toBe(state.clock.day + 7);
    expect(defaultData.warning).toBeUndefined();
    const sameDay = await invokeTool(withLot, 'place_limit_order', {
      inventoryLotId: lotId,
      quantity: 10,
      priceCents: 100,
      expiresDay: state.clock.day,
    });
    expect(sameDay.code).toBe('OK');
    expect((sameDay.data as { warning?: string }).warning).toBeDefined();
  });

  test('a session can opt out of the forced market-rhythm stamp', async () => {
    const run = await createRun({ seed: 'market-rhythm-optout' });
    expect(run.state.extendedSystems?.marketRhythm).toBeUndefined();
    const disabled = createSession(run, undefined, undefined, {
      disableMarketRhythm: true,
    });
    expect(disabled.marketRhythmEnabledBy).toBe('disabled');
    expect(disabled.run.state.extendedSystems?.marketRhythm).toBeUndefined();
    const enabled = createSession(run);
    expect(enabled.marketRhythmEnabledBy).toBe('createSession');
    expect(enabled.run.state.extendedSystems?.marketRhythm).toBeDefined();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(reportStepBps).not.toBeAny();
expectTypeOf(weightClassAdvice).not.toBeAny();
