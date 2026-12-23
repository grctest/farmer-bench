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
    expect(reportStepBps(SEED, 'supply_demand', 250)).toBe(
      reportStepBps(SEED, 'supply_demand', 250),
    );
    expect(
      Math.abs(reportStepBps(SEED, 'supply_demand', 250)),
    ).toBeLessThanOrEqual(200);
  });

  test('report day moves prices once and is idempotent', async () => {
    const state = await base();
    const before = { ...(state.market?.pricesCents ?? {}) };
    const onDay = {
      ...state,
      clock: clockOn(state.clock.yearIndex, 250, state.clock.phase),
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
      clock: clockOn(1, 250, applied.clock.phase),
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

  test('cash bids are noisy but bounded around the spot price', async () => {
    const state = await base();
    const spot = state.market?.pricesCents['corn'] ?? 0;
    expect(spot).toBeGreaterThan(0);
    const bid = cashBidCents(state, 'corn', SEED);
    expect(bid).toBeGreaterThan(0);
    expect(bid ?? 0).toBeLessThanOrEqual(Math.round(spot * 1.04));
  });

  test('a cash bid changes with the year and the phase', async () => {
    const state = await base();
    const clock = state.clock;
    const bid = (yearIndex: number, phase: typeof clock.phase) =>
      cashBidCents({ ...state, clock: { ...clock, yearIndex, phase } }, 'corn', SEED);
    expect(bid(0, clock.phase)).not.toBe(bid(1, clock.phase));
    expect(bid(clock.yearIndex, 'morning')).not.toBe(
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
        limitPriceCentsPerHead: number;
        grossProceedsCents: number;
      };
    };
    expect(data.advice).toBe('sell');
    expect(data.recommendation?.headCount).toBe(10);
    expect(data.recommendation?.grossProceedsCents).toBe(
      (data.recommendation?.limitPriceCentsPerHead ?? 0) * 10,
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
      clock: clockOn(plain.clock.yearIndex, 245, plain.clock.phase),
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
