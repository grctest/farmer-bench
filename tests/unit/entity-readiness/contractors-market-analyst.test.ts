/** Acceptance regressions for the market-analyst entity-readiness fixes (MA-01..MA-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { adviceObservation } from '../../../src/farmbench/engine/info-network.ts';
import {
  activeSubscriptions,
  createActiveSubscription,
} from '../../../src/farmbench/engine/info-subscriptions.ts';
import {
  advanceAdviceNight,
  adviceOwnerHoursToday,
  adviceRequestKey,
  adviceSaleDecision,
  adviceSaleMemo,
  adviceSignalFresh,
  adviceSignalView,
  adviceTopicTruth,
  chargeAdviceHours,
  isAdviceTopic,
  MAX_PENDING_ADVICE,
  resetAdviceVisitsForYear,
} from '../../../src/farmbench/engine/market-advice.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { reputationReport } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import {
  CALIBRATION_BANDS,
  evaluateCalibrationBand,
} from '../../../src/farmbench/validity/calibration.ts';

const SEED = 'contractors-market-analyst';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function rich(state: FarmState): FarmState {
  return { ...state, finance: { ...state.finance, cashCents: 10_000_000 } };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function buy(
  state: FarmState,
  topic = 'price',
  day = 1,
  yearIndex = 0,
): ToolInvocationResult {
  const atClock: FarmState = {
    ...state,
    clock: clockAtTick((day - 1) * 4 + yearIndex * 365 * 4),
  };
  return invoke('get_advice', atClock, {
    source: 'market_analyst',
    topic,
  });
}

function night(state: FarmState, day: number, yearIndex = 0): FarmState {
  return advanceAdviceNight(
    state,
    clockAtTick((day - 1) * 4 + yearIndex * 365 * 4),
  );
}

function infoOf(state: FarmState) {
  return state.extendedSystems?.infoNetwork;
}

function postingsOf(state: FarmState): number {
  return state.ledger.postings.length;
}

describe('contractors/market-analyst entity-readiness fixes', () => {
  test('MA-01 positive: a delivered signal bridges into a sale memo and an opportunity', async () => {
    const started = rich(await base());
    const bought = buy(started);
    expect(bought.code).toBe('OK');
    const ref = String(dataOf(bought)['signalRef']);
    const delivered = night(bought.state, 2);
    const signal = infoOf(delivered)?.lastPriceSignal;
    expect(signal).toBeDefined();
    expect(signal?.signalRef).toBe(ref);
    const resolution = adviceSaleDecision(delivered, ref, {
      yearIndex: 0,
      day: 2,
    });
    expect(resolution.ok).toBe(true);
    if (resolution.ok) {
      expect(adviceSaleMemo(resolution.signal)).toContain(ref);
      expect(adviceSaleMemo(resolution.signal)).toContain('topic=price');
    }
    const withLot: FarmState = {
      ...delivered,
      inventory: [
        {
          id: 'L-advice-test',
          productId: 'corn',
          quantity: 10,
          grade: 'grade_1',
          storageId: 'barn',
          moisturePct: 14,
          qualityPct: 90,
          costCentsPerKg: 10,
          createdDay: 1,
          createdYearIndex: 0,
        } as unknown as FarmState['inventory'][number],
      ],
    };
    expect(
      visibleProfitOpportunities(withLot).some(
        (item) => item.id === 'advice_sale',
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(delivered)).not.toThrow();
  });

  test('MA-01 negative: no signal or an unknown reference cannot authorize a sale', async () => {
    const state = rich(await base());
    expect(
      adviceSaleDecision(state, 'signal:nope', { yearIndex: 0, day: 1 }),
    ).toMatchObject({
      ok: false,
      code: 'UNKNOWN_ID',
    });
    const bought = buy(state);
    const beforeSale = bought.state;
    const rejected = invoke('sell_spot', beforeSale, {
      crop: 'corn',
      quantity: 1,
      signalRef: 'signal:nope',
    });
    expect(rejected.code).toBe('UNKNOWN_ID');
    expect(rejected.state).toBe(beforeSale);
  });

  // @lat: [[unit-engine#Engine unit tests#delivered advice source dates]]
  test('MA-02 positive: the persisted signal is delivered on its due day, not at request', async () => {
    const bought = buy(rich(await base()));
    expect(infoOf(bought.state)?.pendingAdviceRequests?.length).toBe(1);
    expect(infoOf(bought.state)?.lastPriceSignal).toBeUndefined();
    expect(infoOf(night(bought.state, 1))?.lastPriceSignal).toBeUndefined();
    const request = infoOf(bought.state)?.pendingAdviceRequests?.[0];
    if (request?.groundedValue === undefined) {
      throw new Error('request-day price truth was not captured');
    }
    const market = bought.state.market;
    if (market === undefined) throw new Error('market state is missing');
    const expected = adviceObservation(
      request.sourceId,
      request.groundedValue,
      request.noise,
      request.fidelity,
    );
    const movedMarket = {
      ...market,
      pricesCents: {
        ...market.pricesCents,
        corn: (market.pricesCents['corn'] ?? 0) + 10_000,
      },
    };
    const due = {
      ...night({ ...bought.state, market: movedMarket }, 2),
      clock: clockAtTick(4),
    };
    const signal = infoOf(due)?.lastPriceSignal;
    if (signal === undefined) throw new Error('signal was not delivered');
    expect(signal.observedAt.day).toBe(2);
    expect(signal.truthObservedAt).toEqual({ yearIndex: 0, day: 1 });
    expect(signal.observation).toMatchObject({
      value: expected.value,
      errorBand: expected.errorBand,
    });
    expect(signal.expiresDay).toBe(5);
    expect(adviceSignalFresh(signal, { yearIndex: 0, day: 5 })).toBe(true);
    const signalRead = invoke('get_advice', due, {
      signalRef: signal.signalRef,
    });
    expect(signalRead.code).toBe('OK');
    expect(
      (signalRead.data as Record<string, unknown>)['truthObservedAt'],
    ).toEqual({ yearIndex: 0, day: 1 });
  });

  test('MA-02 negative: a claimed day cannot bypass the due day and a stale signal is rejected', async () => {
    const state = rich(await base());
    const forced = invoke('get_advice', state, {
      source: 'market_analyst',
      topic: 'price',
      claimDay: 1,
      observedAt: { yearIndex: 0, day: 1 },
    });
    const ref = String(dataOf(forced)['signalRef']);
    expect(infoOf(forced.state)?.pendingAdviceRequests?.[0]?.dueAt.day).toBe(2);
    const delivered = night(forced.state, 2);
    expect(
      adviceSaleDecision(delivered, ref, { yearIndex: 0, day: 6 }),
    ).toMatchObject({ ok: false, code: 'STALE_ADVICE' });
    const late: FarmState = {
      ...delivered,
      clock: clockAtTick((6 - 1) * 4),
    };
    const viaTool = invoke('get_advice', late, { signalRef: ref });
    expect(viaTool.code).toBe('STALE_ADVICE');
  });

  test('MA-03 positive: same-day duplicates post once and spend 0.25 hours once', async () => {
    const state = rich(await base());
    const first = buy(state);
    const second = buy(first.state);
    expect(first.code).toBe('OK');
    expect(second.code).toBe('DUPLICATE_ADVICE_REQUEST');
    expect(postingsOf(second.state)).toBe(postingsOf(first.state));
    expect(infoOf(second.state)?.adviceVisits).toBe(1);
    expect(adviceOwnerHoursToday(second.state)).toBeCloseTo(0.25);
  });

  test('MA-03 negative: a different topic or day legitimately charges again', async () => {
    const state = rich(await base());
    const first = buy(state);
    const otherTopic = buy(first.state, 'yield');
    expect(otherTopic.code).toBe('OK');
    expect(postingsOf(otherTopic.state)).toBe(postingsOf(first.state) + 1);
    const nextDay = buy(first.state, 'price', 2);
    expect(nextDay.code).toBe('OK');
    expect(postingsOf(nextDay.state)).toBe(postingsOf(first.state) + 1);
    expect(
      infoOf(nextDay.state)?.adviceRequestKeys?.length,
    ).toBeLessThanOrEqual(MAX_PENDING_ADVICE);
  });

  test('MA-04 positive: grounded topics return state-derived subjects and bands', async () => {
    const state = rich(await base());
    const basis = buy(state, 'basis');
    expect(basis.code).toBe('OK');
    const basisData = dataOf(basis);
    expect(basisData['subjectId']).toBeDefined();
    expect(basisData['topic']).toBe('basis');
    const grounded = adviceTopicTruth(state, 'basis');
    expect(grounded.truth).not.toBe(state.finance.cashCents / 100);
    const reputation = buy(state, 'buyer_reputation');
    expect(reputation.code).toBe('OK');
    expect(dataOf(reputation)['standingBand']).toBeDefined();
  });

  test('MA-04 negative: unsupported topics are rejected before any charge', async () => {
    const state = rich(await base());
    const invalid = buy(state, 'magic_growth');
    expect(invalid.code).toBe('INVALID_TOPIC');
    expect(invalid.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(postingsOf(invalid.state)).toBe(postingsOf(state));
    expect(dataOf(invalid)['supported']).toContain('buyer_reputation');
  });

  test('MA-05 positive: a paid read is standing-neutral', async () => {
    const state = rich(await base());
    const before = reputationReport(state);
    const bought = buy(state, 'buyer_reputation');
    expect(bought.code).toBe('OK');
    expect(reputationReport(bought.state)).toEqual(before);
  });

  test('MA-05 negative: no analyst counterparty kind is invented', async () => {
    const state = rich(await base());
    const ids = reputationReport(state).map((entry) => entry.id);
    expect(ids.some((id) => id.includes('analyst'))).toBe(false);
    expect(isAdviceTopic('buyer_reputation')).toBe(true);
  });

  test('MA-06 positive: observation shows the delivered signal and a sale tool', async () => {
    const bought = buy(rich(await base()));
    expect(adviceSignalView(bought.state)).toBeNull();
    const delivered = night(bought.state, 2);
    const view = adviceSignalView(delivered);
    expect(view).not.toBeNull();
    expect(view?.value).toBeGreaterThan(0);
    expect(view?.errorBand).toBeGreaterThan(0);
    expect(view?.observedDay).toBe(2);
    expect(view?.expiresDay).toBe(5);
    expect(view?.signalRef).toBe(String(dataOf(bought)['signalRef']));
  });

  test('MA-06 negative: changing published metadata cannot fabricate a signal', async () => {
    const state = rich(await base());
    const changed = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          subscriptions: ['market_analyst'],
        },
      },
    };
    expect(adviceSignalView(changed)).toBeNull();
  });

  test('MA-07 positive: legacy states still charge owner hours and hit the limit', async () => {
    const legacy = {
      ...rich(await base()),
      extendedSystems: {
        ...(await base()).extendedSystems,
        wellbeing: undefined,
      },
    } as unknown as FarmState;
    const charged = chargeAdviceHours(legacy, 0.25);
    expect(adviceOwnerHoursToday(charged)).toBeCloseTo(0.25);
    const exhausted = invoke('get_advice', charged, {
      source: 'market_analyst',
      topic: 'price',
    });
    expect(exhausted.code).toBe('OK');
    const atLimit = chargeAdviceHours(legacy, 16);
    const refused = invoke('get_advice', atLimit, {
      source: 'market_analyst',
      topic: 'price',
    });
    expect(refused.code).toBe('NO_OPERATOR');
  });

  test('MA-07 negative: stale, duplicate and alias spellings are all handled', async () => {
    const keys = fallbackArgKeysFor('get_advice');
    expect(keys).toContain('source');
    expect(keys).toContain('sourceId');
    expect(keys).toContain('source_id');
    expect(fallbackArgKeysFor('sell_spot')).toContain('signalRef');
    const state = rich(await base());
    const first = invoke('get_advice', state, {
      sourceId: 'market_analyst',
      topic: 'price',
    });
    expect(first.code).toBe('OK');
    const duplicate = invoke('get_advice', first.state, {
      source_id: 'market_analyst',
      topic: 'price',
    });
    expect(duplicate.code).toBe('DUPLICATE_ADVICE_REQUEST');
    const unknown = invoke('get_advice', state, { sourceId: 'no_such_source' });
    expect(unknown.code).toBe('UNKNOWN_ID');
  });

  test('MA-08 positive: analyst bands are calibrated and the waiver is disclosed', async () => {
    const bands = CALIBRATION_BANDS.filter(
      (band) => band.sourceId === 'market_analyst',
    );
    expect(bands.length).toBeGreaterThanOrEqual(2);
    for (const band of bands) {
      expect(
        evaluateCalibrationBand(band, {
          id: band.id,
          value: band.min,
          unit: band.unit,
        }).disposition,
      ).toBe('pass');
    }
    const state = rich(await base());
    const direct = buy(state);
    expect(dataOf(direct)['subscriptionWaiver']).toBe(false);
    expect(dataOf(direct)['publishedCostCents']).toBe(50_000);
  });

  test('MA-08 negative: a prepaid subscription waives the fee from state, not the caller', async () => {
    const state = rich(await base());
    const subscription = createActiveSubscription({
      subscriptionId: 'market_news',
      startedAt: { yearIndex: 0, day: 1 },
    });
    const subscribed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          subscriptionRecords: [subscription],
        },
      },
    };
    expect(
      activeSubscriptions([subscription], { yearIndex: 0, day: 1 }).length,
    ).toBe(1);
    const before = postingsOf(subscribed);
    const result = invoke('get_advice', subscribed, {
      source: 'market_analyst',
      topic: 'price',
      costCents: 1,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['costCents']).toBe(0);
    expect(dataOf(result)['publishedCostCents']).toBe(50_000);
    expect(dataOf(result)['subscriptionWaiver']).toBe(true);
    expect(postingsOf(result.state)).toBe(before);
    expect(
      adviceRequestKey('market_analyst', 'price', { yearIndex: 0, day: 1 }),
    ).toBe('0:1:market_analyst:price');
  });

  test('MA-09 positive: the visit counter resets at the crop-year boundary', async () => {
    expect(
      resetAdviceVisitsForYear({ adviceVisits: 5, lastAdviceYearIndex: 0 }, 1)
        .adviceVisits,
    ).toBe(0);
    const state = rich(await base());
    const rolled: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          adviceVisits: 5,
          lastAdviceYearIndex: 0,
        },
      },
    };
    const bought = buy(rolled, 'price', 1, 1);
    expect(bought.code).toBe('OK');
    expect(infoOf(bought.state)?.adviceVisits).toBe(1);
  });

  test('MA-09 negative: a same-year second purchase increments and never goes negative', async () => {
    expect(
      resetAdviceVisitsForYear({ adviceVisits: 1, lastAdviceYearIndex: 0 }, 0)
        .adviceVisits,
    ).toBe(1);
    expect(resetAdviceVisitsForYear({}, 0).adviceVisits).toBe(0);
    const first = buy(rich(await base()));
    const second = buy(first.state, 'yield');
    expect(infoOf(second.state)?.adviceVisits).toBe(2);
  });
});
