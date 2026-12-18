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

  test('weight classes give coherent advice', () => {
    expect(weightClassAdvice(300, 'cattle').advice).toBe('wait');
    expect(weightClassAdvice(500, 'cattle').advice).toBe('finish');
    expect(weightClassAdvice(620, 'cattle').cls).toBe('target');
    expect(weightClassAdvice(620, 'cattle').advice).toBe('sell');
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
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(reportStepBps).not.toBeAny();
expectTypeOf(weightClassAdvice).not.toBeAny();
