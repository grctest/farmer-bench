/** Market rhythm: report days, cash-bid cadence and weight classes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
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
      clock: { ...state.clock, day: 250 },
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
      clock: { ...applied.clock, day: 250, yearIndex: 1 },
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
    expect(weightClassAdvice(620, 'cattle').cls).toBe('target');
    expect(weightClassAdvice(900, 'cattle').cls).toBe('heavy');
  });

  test('alerts feed observation and tools are reachable', async () => {
    const plain = await base();
    expect(marketRhythmAlerts(plain)).toHaveLength(0);
    const state = {
      ...enableMarketRhythm(plain),
      clock: { ...plain.clock, day: 245 },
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
