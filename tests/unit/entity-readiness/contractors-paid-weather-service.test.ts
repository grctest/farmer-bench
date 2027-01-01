/** Acceptance regressions for the paid_weather_service entity-readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  adviceObservation,
  adviceSource,
  MIN_ADVICE_ERROR_BAND_MULTIPLIER,
} from '../../../src/farmbench/engine/info-network.ts';
import {
  type AdviceRead,
  adviceReadId,
} from '../../../src/farmbench/engine/info-state.ts';
import {
  activeSubscriptions,
  adviceSubscriptionMultiplier,
  advisedLagDays,
  createActiveSubscription,
} from '../../../src/farmbench/engine/info-subscriptions.ts';
import type { PriceSignal } from '../../../src/farmbench/engine/market-advice.ts';
import { advanceAdviceNight } from '../../../src/farmbench/engine/market-advice.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
} from '../../../src/farmbench/engine/weather.ts';
import { workWindowForDay } from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import {
  isReadOnlyTool,
  normalizeToolArgKeys,
  type ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-paid-weather-service]]
const SEED = 'contractors-paid-weather-service';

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

function infoOf(
  state: FarmState,
): NonNullable<NonNullable<FarmState['extendedSystems']>['infoNetwork']> {
  return (state.extendedSystems?.infoNetwork ?? { rumours: 0 }) as NonNullable<
    NonNullable<FarmState['extendedSystems']>['infoNetwork']
  >;
}

function subscribe(state: FarmState, subscriptionId: string): FarmState {
  const result = invoke('subscribe', state, { subscriptionId });
  expect(result.code).toBe('OK');
  return result.state;
}

function addSensor(state: FarmState): FarmState {
  const result = invoke('buy_sensor', state, {
    sensorId: 'farm_weather_station',
  });
  expect(result.code).toBe('OK');
  return result.state;
}

const FROST_READ_ID = adviceReadId({
  seed: SEED,
  current: { yearIndex: 0, day: 1 },
  sourceId: 'paid_weather_service',
  topic: 'frost',
});

function frostRead(overrides: Partial<AdviceRead> = {}): AdviceRead {
  return {
    id: FROST_READ_ID,
    sourceId: 'paid_weather_service',
    topic: 'frost',
    value: 0,
    errorBand: 1,
    observedAt: { yearIndex: 0, day: 1 },
    expiresAt: { yearIndex: 0, day: 4 },
    minTempC: 0,
    ...overrides,
  };
}

function withReads(state: FarmState, reads: readonly AdviceRead[]): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: { ...infoOf(state), adviceReads: [...reads] },
    },
  };
}

function harvestable(state: FarmState): FarmState {
  return {
    ...state,
    fields: [
      {
        ...state.fields[0]!,
        cropStand: {
          cropId: 'potato',
          cumulativeQuality: 1,
        } as unknown as NonNullable<(typeof state.fields)[number]['cropStand']>,
      },
      ...state.fields.slice(1),
    ],
  };
}

describe('PWS-01 weather topic returns a real seeded forecast', () => {
  test('positive: weather read carries a bounded forecast point and interval', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const forecast = data['forecast'] as {
      readonly point: {
        readonly tMinC: number;
        readonly tMaxC: number;
        readonly precipMm: number;
      };
      readonly confidence: {
        readonly tMinC: {
          readonly p10: number;
          readonly p50: number;
          readonly p90: number;
        };
      };
    };
    expect(forecast.point.tMinC).toBe(forecast.confidence.tMinC.p50);
    expect(forecast.confidence.tMinC.p10).toBeLessThanOrEqual(
      forecast.confidence.tMinC.p50,
    );
    expect(forecast.confidence.tMinC.p50).toBeLessThanOrEqual(
      forecast.confidence.tMinC.p90,
    );
    expect(forecast.point.precipMm).toBeGreaterThanOrEqual(0);
  });

  test('positive: station plus subscription tighten the paid forecast band', async () => {
    const state = rich(await base());
    const baseline = dataOf(
      invoke('get_advice', state, {
        source: 'paid_weather_service',
        topic: 'weather',
      }),
    );
    const upgraded = addSensor(subscribe(state, 'weather_premium'));
    const improved = dataOf(
      invoke('get_advice', upgraded, {
        source: 'paid_weather_service',
        topic: 'weather',
      }),
    );
    const width = (value: unknown) => {
      const interval = (
        value as {
          readonly confidence: {
            readonly tMinC: { readonly p10: number; readonly p90: number };
          };
        }
      ).confidence.tMinC;
      return interval.p90 - interval.p10;
    };
    expect(width(improved['forecast'])).toBeLessThan(
      width(baseline['forecast']),
    );
  });

  test('negative: unknown topics are rejected and no field echoes cash/100', async () => {
    const state = rich(await base());
    const unknown = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'unknown',
    });
    expect(unknown.code).toBe('INVALID_TOPIC');
    const weather = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    const observation = dataOf(weather)['observation'] as {
      readonly value: number;
    };
    expect(observation.value).not.toBeCloseTo(state.finance.cashCents / 100);
  });

  test('negative: a free alternative reports lower fidelity than the paid tier', async () => {
    const state = rich(await base());
    const paid = dataOf(
      invoke('get_advice', state, {
        source: 'paid_weather_service',
        topic: 'weather',
      }),
    );
    const free = dataOf(
      invoke('get_advice', state, {
        source: 'extension_bulletin',
        topic: 'weather',
      }),
    );
    expect(paid['observationFidelity']).toBeGreaterThan(
      free['observationFidelity'] as number,
    );
  });
});

describe('PWS-03 paid advice reaches a harvest decision', () => {
  test('positive: a delivered paid frost signal refuses harvest with signal attribution', async () => {
    const baseState = harvestable(rich(await base()));
    const signalRef = 'signal:delivered:frost-pws-03';
    const state: FarmState = {
      ...baseState,
      extendedSystems: {
        ...baseState.extendedSystems,
        infoNetwork: {
          ...infoOf(baseState),
          deliveredSignals: {
            [signalRef]: {
              id: 'delivered:frost-pws-03',
              sourceId: 'paid_weather_service',
              topic: 'frost',
              signalRef,
              observation: {
                sourceId: 'paid_weather_service',
                kind: 'weather_service',
                value: -5,
                errorBand: 1,
                accuracy: 0.82,
                bias: 0.01,
                conflictOfInterest: false,
              },
              observedAt: { yearIndex: 0, day: 1 },
              dueAt: { yearIndex: 0, day: 1 },
              expiresYearIndex: 0,
              expiresDay: 4,
              costCents: 0,
              ownerHours: 0,
              expiresAt: { yearIndex: 0, day: 4 },
              signalExpiry: { yearIndex: 0, day: 4 },
              capBps: 100,
              accuracy: 0.82,
              standingEffect: 'advice-error-band',
            },
          },
        },
      },
    };
    const result = createOperationWorkOrder(state, 'harvest', {
      fieldId: state.fields[0]!.id,
    });
    expect(result.code).toBe('FROST_RISK');
    expect(dataOf(result)['signalRef']).toBe(signalRef);
    expect(dataOf(result)['enablingTool']).toBe('get_advice');
    expect(JSON.stringify(result)).not.toContain(SEED);
  });

  test('negative: absent and stale reads leave the seed/frost gates untouched', async () => {
    const state = harvestable(rich(await base()));
    const absent = createOperationWorkOrder(state, 'harvest', {
      fieldId: state.fields[0]!.id,
    });
    expect(absent.code).not.toBe('FROST_RISK');
    const stale = withReads(state, [
      frostRead({ expiresAt: { yearIndex: 0, day: 2 } }),
    ]);
    const later = { ...stale, clock: clockAtTick(3 * 4) };
    const result = createOperationWorkOrder(later, 'harvest', {
      fieldId: state.fields[0]!.id,
    });
    expect(result.code).not.toBe('FROST_RISK');
  });
});

describe('PWS-02/PWS-14 freshness is stored, rejected and dated', () => {
  test('positive: a paid read persists issued/expiry dates and survives invariants', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(result.code).toBe('OK');
    const info = infoOf(result.state);
    expect(info.lastForecastDay).toBe(state.clock.day);
    expect(info.adviceReads?.length).toBe(1);
    expect(info.adviceReads?.[0]?.expiresAt.day).toBe(state.clock.day + 3);
    assertStateInvariants(result.state);
  });

  test('positive: a stale retained read is rejected when referenced', async () => {
    const state = rich(await base());
    const first = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    const readId = dataOf(first)['adviceReadId'] as string;
    const later = {
      ...first.state,
      clock: clockAtTick(4 * 4),
    };
    const stale = invoke('get_advice', later, {
      source: 'paid_weather_service',
      topic: 'weather',
      adviceReadId: readId,
    });
    expect(stale.code).toBe('STALE_ADVICE');
  });

  test('negative: the caller cannot supply an expiry date', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
      expiresAt: { yearIndex: 99, day: 99 },
    });
    expect(dataOf(result)['expiresAt']).toEqual({
      yearIndex: state.clock.yearIndex,
      day: state.clock.day + 3,
    });
  });
});

describe('PWS-05/PWS-06 subscription fidelity is source-scoped', () => {
  test('positive: a covering subscription reduces its source lag', async () => {
    const state = rich(await base());
    const subscribed = subscribe(state, 'agronomy_service');
    const current = { yearIndex: 0, day: 1 };
    const records = infoOf(subscribed).subscriptionRecords;
    const later = activeSubscriptions(records, current);
    expect(later.length).toBe(1);
    expect(advisedLagDays(1, records, current, 'crop_consultant')).toBe(0);
  });

  test('negative: weather_premium does not make an uncovered analyst timely', async () => {
    const current = { yearIndex: 0, day: 1 };
    const records = [
      createActiveSubscription({
        subscriptionId: 'weather_premium',
        startedAt: current,
      }),
    ];
    expect(advisedLagDays(1, records, current, 'market_analyst')).toBe(1);
    const state = rich(await base());
    const paid = dataOf(
      invoke('get_advice', subscribe(state, 'weather_premium'), {
        source: 'market_analyst',
        topic: 'price',
      }),
    );
    expect(paid['costCents']).toBe(50_000);
    expect(paid['lagDays']).toBe(1);
  });

  test('positive: weather fidelity tightens only under an active weather tier', () => {
    const current = { yearIndex: 0, day: 1 };
    const weatherService = adviceSource('paid_weather_service');
    const records = [
      createActiveSubscription({
        subscriptionId: 'weather_premium',
        startedAt: current,
      }),
    ];
    expect(
      adviceSubscriptionMultiplier(
        records,
        weatherService.kind,
        current,
        weatherService.id,
      ),
    ).toBeLessThan(1);
  });

  test('negative: an unmatched kind gets no fidelity from an advisory bundle', () => {
    const current = { yearIndex: 0, day: 1 };
    const vet = adviceSource('herd_veterinarian');
    const records = [
      createActiveSubscription({
        subscriptionId: 'advisory_desk',
        startedAt: current,
      }),
    ];
    expect(
      adviceSubscriptionMultiplier(records, vet.kind, current, vet.id),
    ).toBe(1);
  });
});

describe('PWS-07 reported error band reflects paid fidelity', () => {
  test('positive: fidelity narrows the published bound with a floor', () => {
    const baseline = adviceObservation('paid_weather_service', 100, 0);
    const tightened = adviceObservation('paid_weather_service', 100, 0, 0.3);
    expect(tightened.errorBand).toBeLessThan(baseline.errorBand);
    expect(tightened.errorBand).toBeGreaterThanOrEqual(
      baseline.errorBand * MIN_ADVICE_ERROR_BAND_MULTIPLIER,
    );
    const floored = adviceObservation('paid_weather_service', 100, 0, -5);
    expect(floored.errorBand).toBeGreaterThanOrEqual(
      baseline.errorBand * MIN_ADVICE_ERROR_BAND_MULTIPLIER,
    );
  });

  test('negative: the default band stays the published-parameter band', () => {
    const source = adviceSource('paid_weather_service');
    const observation = adviceObservation('paid_weather_service', 100, 0);
    const spread = 1 - source.accuracy;
    const bound =
      (Math.abs(source.bias) + spread) *
      Math.max(1, Math.abs(observation.value)) *
      1.5;
    expect(observation.errorBand).toBe(Math.ceil(bound * 4) / 4);
  });
});

describe('PWS-10 the service is observable', () => {
  test('positive: an engaged farm sees the priced info seam and lever', async () => {
    const state = subscribe(rich(await base()), 'weather_premium');
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.info?.subscriptionIds).toContain('weather_premium');
    const weatherTier = observation.info?.availableSubscriptions.find(
      (offer) => offer.id === 'weather_premium',
    );
    expect(weatherTier?.costCents).toBe(18_000);
    expect(
      observation.opportunities?.some((item) => item.tool === 'subscribe'),
    ).toBe(true);
  });

  test('negative: a run with no seam publishes no phantom reads or subscriptions', async () => {
    const observation = buildObservation(rich(await base()), { seed: SEED });
    expect(observation.info?.enablingTool).toBe('get_advice');
    expect(observation.info?.adviceSources.map((source) => source.id)).toEqual([
      'neighbour_coffee',
      'extension_bulletin',
      'crop_consultant',
      'herd_veterinarian',
      'farm_lender',
      'equipment_dealer',
      'market_analyst',
      'paid_weather_service',
    ]);
    expect(observation.info?.adviceReads).toEqual([]);
    expect(observation.info?.pendingAdvice).toEqual([]);
    expect(observation.info?.subscriptionIds).toEqual([]);
  });
});

describe('PWS-11 work windows use the run seed on enable', () => {
  test('positive: first cached day matches the seeded nightly derivation', async () => {
    const state = { ...(await base()), clock: clockAtTick(200 * 4) };
    const result = invoke('manage_work_windows', state, { action: 'enable' });
    const cached = result.state.extendedSystems?.workWindow?.today;
    expect(cached).toEqual(workWindowForDay(SEED, 0, 201));
  });

  test('negative: default seed keeps the legacy first-day cache', async () => {
    const tool = findTool('manage_work_windows');
    if (tool === undefined) throw new TypeError('missing tool');
    const state = { ...(await base()), clock: clockAtTick(200 * 4) };
    const result = tool.invoke(state, { action: 'enable' });
    expect(result.state.extendedSystems?.workWindow?.today).toEqual(
      workWindowForDay('farmbench', 0, 201),
    );
  });
});

describe('PWS-09 aliases reach the handler', () => {
  test('positive: provider schemas advertise the accepted aliases', () => {
    const adviceKeys = fallbackArgKeysFor('get_advice');
    const subscribeKeys = fallbackArgKeysFor('subscribe');
    expect(adviceKeys).toContain('sourceId');
    expect(adviceKeys).toContain('source_id');
    expect(subscribeKeys).toContain('subscription');
    expect(subscribeKeys).toContain('subscription_id');
    expect(normalizeToolArgKeys({ source_id: 'paid_weather_service' })).toEqual(
      { source_id: 'paid_weather_service', sourceId: 'paid_weather_service' },
    );
  });

  test('negative: an unknown argument key is not published by the schema', () => {
    expect(fallbackArgKeysFor('get_advice')).not.toContain('notARealKey');
    const descriptor = exportToolSchemas().find(
      (item) => item.name === 'get_advice',
    );
    const properties = (descriptor?.inputSchema?.['properties'] ??
      {}) as Record<string, unknown>;
    expect(Object.keys(properties)).not.toContain('notARealKey');
  });
});

describe('PWS-16 paid reads are no longer classified as read-only', () => {
  test('positive: get_advice declares readOnly false', () => {
    const tool = findTool('get_advice');
    expect(tool).toBeDefined();
    expect(isReadOnlyTool(tool!)).toBe(false);
  });

  test('negative: free observation tools remain read-only', () => {
    expect(isReadOnlyTool(findTool('get_observation')!)).toBe(true);
  });
});

describe('PWS-12 session-level priced delta', () => {
  test('positive: subscribe and weather advice dispatch through a session', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const subscribed = await invokeTool(session, 'subscribe', {
      subscriptionId: 'weather_premium',
    });
    expect(subscribed.ok).toBe(true);
    const advice = await invokeTool(session, 'get_advice', {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(advice.ok).toBe(true);
    assertStateInvariants(session.run.state);
    expect(
      session.run.state.extendedSystems?.infoNetwork?.adviceReads?.length,
    ).toBe(1);
  });

  test('negative: an unsubscribed control keeps the published visit fee', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const advice = await invokeTool(session, 'get_advice', {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(advice.ok).toBe(true);
    expect((advice.data as { costCents: number }).costCents).toBe(2_000);
  });
});

describe('PWS-04 detailed forecast bands require weather_premium', () => {
  type ForecastPayload = {
    readonly weatherPremium: boolean;
    readonly bandDetail?: string;
    readonly enablingTool?: string;
    readonly forecasts: readonly {
      readonly bandDetail: string;
      readonly confidence: {
        readonly tMaxC: { readonly p10: number; readonly p90: number };
      };
    }[];
  };

  test('free readers get a usable coarse band; subscribers get the detailed band', async () => {
    const freeSession = createSession(await createRun({ seed: SEED }));
    const free = await invokeTool(freeSession, 'get_weather_forecast', {
      days: 3,
    });
    expect(free.ok).toBe(true);
    const freeData = free.data as ForecastPayload;
    expect(freeData.weatherPremium).toBe(false);
    expect(freeData.bandDetail).toBe('coarse');
    expect(freeData.enablingTool).toBe('subscribe');
    expect(freeData.forecasts[0]?.bandDetail).toBe('coarse');
    const freeWidth =
      (freeData.forecasts[0]?.confidence.tMaxC.p90 ?? 0) -
      (freeData.forecasts[0]?.confidence.tMaxC.p10 ?? 0);
    expect(freeWidth).toBeGreaterThan(0);

    const premiumSession = createSession(await createRun({ seed: SEED }));
    const subscribed = await invokeTool(premiumSession, 'subscribe', {
      subscriptionId: 'weather_premium',
    });
    expect(subscribed.ok).toBe(true);
    const premium = await invokeTool(premiumSession, 'get_weather_forecast', {
      days: 3,
    });
    expect(premium.ok).toBe(true);
    const premiumData = premium.data as ForecastPayload;
    expect(premiumData.weatherPremium).toBe(true);
    expect(premiumData.forecasts[0]?.bandDetail).toBe('premium');
    const premiumWidth =
      (premiumData.forecasts[0]?.confidence.tMaxC.p90 ?? 0) -
      (premiumData.forecasts[0]?.confidence.tMaxC.p10 ?? 0);
    expect(premiumWidth).toBeLessThan(freeWidth);
    assertStateInvariants(premiumSession.run.state);
  });
});

describe('Honest-advice F1: provisional weather reads never publish the raw truth', () => {
  test('cold read centres every published temperature field on the noisy observation', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'extension_bulletin',
      topic: 'cold',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const observation = data['observation'] as { readonly value: number };
    const forecast = data['forecast'] as {
      readonly point: { readonly tMinC: number };
      readonly confidence: {
        readonly tMinC: {
          readonly p10: number;
          readonly p50: number;
          readonly p90: number;
        };
      };
    };
    expect(data['coldIndex']).toBe(observation.value);
    expect(forecast.point.tMinC).toBe(observation.value);
    expect(forecast.confidence.tMinC.p50).toBe(observation.value);
    expect(forecast.confidence.tMinC.p10).toBeLessThanOrEqual(
      observation.value,
    );
    expect(forecast.confidence.tMinC.p90).toBeGreaterThanOrEqual(
      observation.value,
    );
  });

  test('storm read omits the categorical truth and work-window verdict', async () => {
    const data = dataOf(
      invoke('get_advice', rich(await base()), {
        source: 'paid_weather_service',
        topic: 'storm',
      }),
    );
    expect(data['storm']).toBeUndefined();
    expect(data['workWindowCode']).toBeUndefined();
  });

  test('a 365-day cold sweep never publishes the raw forecast truth', async () => {
    const baseState = rich(await base());
    const adviceField = baseState.fields.find(
      (field) => field.cropStand !== undefined,
    );
    const fieldOptions =
      adviceField === undefined
        ? undefined
        : {
            fieldId: adviceField.id,
            profile: fieldWeatherProfileForField(adviceField),
            ...(baseState.climate === undefined
              ? {}
              : { climate: baseState.climate }),
            yearIndex: 0,
          };
    let differing = 0;
    let leaked = 0;
    for (let day = 1; day <= 365; day += 1) {
      const state = { ...baseState, clock: clockAtTick((day - 1) * 4) };
      const result = invoke('get_advice', state, {
        source: 'extension_bulletin',
        topic: 'cold',
      });
      expect(result.code).toBe('OK');
      const data = dataOf(result);
      const observation = data['observation'] as { readonly value: number };
      const forecast = data['forecast'] as {
        readonly point: { readonly tMinC: number };
      };
      const targetDay = Math.min(365, day + 1);
      const truth = forecastWeatherWithConfidence(
        SEED,
        targetDay,
        targetDay - day,
        day,
        fieldOptions,
      ).point.tMinC;
      if (observation.value !== truth) {
        differing += 1;
        if (data['coldIndex'] === truth || forecast.point.tMinC === truth) {
          leaked += 1;
        }
      }
      expect(data['coldIndex']).toBe(observation.value);
      expect(forecast.point.tMinC).toBe(observation.value);
    }
    expect(differing).toBeGreaterThan(0);
    expect(leaked).toBe(0);
  });
});

describe('Honest-advice F2: paid weather commits through the dispatcher', () => {
  test('every weather topic delivers a valid same-day signal', async () => {
    for (const topic of [
      'weather',
      'heat',
      'cold',
      'storm',
      'frost',
    ] as const) {
      const run = await createRun({ seed: SEED });
      const session = createSession(run);
      const advice = await invokeTool(session, 'get_advice', {
        source: 'paid_weather_service',
        topic,
      });
      expect(advice.ok).toBe(true);
      assertStateInvariants(session.run.state);
      const info = session.run.state.extendedSystems?.infoNetwork;
      const ref = (advice.data as { signalRef?: string }).signalRef;
      expect(typeof ref).toBe('string');
      const signal = info?.deliveredSignals?.[ref as string];
      expect(signal?.topic).toBe(topic);
      expect(signal?.observation.value).toBeDefined();
      const delivered = advanceAdviceNight(session.run.state, clockAtTick(0));
      assertStateInvariants(delivered);
      expect(
        delivered.extendedSystems?.infoNetwork?.deliveredSignals?.[
          ref as string
        ]?.topic,
      ).toBe(topic);
    }
  });
});

function deliveredSignal(
  topic: string,
  value: number,
  overrides: Partial<PriceSignal> = {},
): PriceSignal {
  const observedAt = { yearIndex: 0, day: 1 };
  return {
    id: `delivered:${topic}`,
    sourceId: 'paid_weather_service',
    topic,
    signalRef: `signal:${topic}`,
    observation: {
      sourceId: 'paid_weather_service',
      kind: 'weather_service',
      value,
      errorBand: 0.05,
      accuracy: 0.82,
      bias: 0.01,
      conflictOfInterest: false,
    },
    observedAt,
    dueAt: observedAt,
    expiresYearIndex: 0,
    expiresDay: 4,
    costCents: 0,
    ownerHours: 0,
    expiresAt: { yearIndex: 0, day: 4 },
    signalExpiry: { yearIndex: 0, day: 4 },
    capBps: 100,
    accuracy: 0.82,
    standingEffect: 'advice-error-band',
    ...overrides,
  };
}

function withSignals(
  state: FarmState,
  signals: readonly PriceSignal[],
): FarmState {
  const deliveredSignals: Record<string, PriceSignal> = {};
  for (const signal of signals) deliveredSignals[signal.signalRef] = signal;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        ...infoOf(state),
        deliveredSignals: {
          ...infoOf(state).deliveredSignals,
          ...deliveredSignals,
        },
      },
    },
  };
}

describe('PW-01 heat and cold gate work', () => {
  test('positive: heat refuses harvest/spray/plant at the published trigger', async () => {
    const state = harvestable(rich(await base()));
    const hot = withSignals(state, [deliveredSignal('heat', 35)]);
    for (const operation of ['harvest', 'spray', 'plant'] as const) {
      const result = createOperationWorkOrder(hot, operation, {
        fieldId: state.fields[0]!.id,
      });
      expect(result.code).toBe('HEAT_RISK');
      expect(dataOf(result)['enablingTool']).toBe('get_advice');
    }
    const cool = withSignals(state, [deliveredSignal('heat', 20)]);
    expect(
      createOperationWorkOrder(cool, 'harvest', {
        fieldId: state.fields[0]!.id,
      }).code,
    ).not.toBe('HEAT_RISK');
  });

  test('positive: cold refuses a frost-tender harvest only below the threshold', async () => {
    const state = harvestable(rich(await base()));
    const cold = withSignals(state, [deliveredSignal('cold', -2)]);
    const gated = createOperationWorkOrder(cold, 'harvest', {
      fieldId: state.fields[0]!.id,
    });
    expect(gated.code).toBe('COLD_RISK');
    expect(dataOf(gated)['enablingTool']).toBe('get_advice');
    const mild = withSignals(state, [deliveredSignal('cold', 4)]);
    expect(
      createOperationWorkOrder(mild, 'harvest', {
        fieldId: state.fields[0]!.id,
      }).code,
    ).not.toBe('COLD_RISK');
  });
});

describe('PW-20 storm signal gates only its observed day', () => {
  test('positive: an aged same-day-only storm signal stops blocking', async () => {
    const state = harvestable(rich(await base()));
    const storm = deliveredSignal('storm', 1, { topicData: { storm: true } });
    const sameDay = withSignals(state, [storm]);
    expect(
      createOperationWorkOrder(sameDay, 'till', {
        fieldId: state.fields[0]!.id,
      }).code,
    ).toBe('LIGHTNING_WINDOW');
    const later = withSignals({ ...state, clock: clockAtTick(2 * 4) }, [storm]);
    expect(
      createOperationWorkOrder(later, 'till', {
        fieldId: state.fields[0]!.id,
      }).code,
    ).not.toBe('LIGHTNING_WINDOW');
  });
});

describe('PW-17 zero-lag paid weather is decision-usable the same day', () => {
  test('positive: the returned signalRef resolves in deliveredSignals at once', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const ref = data['signalRef'] as string;
    expect(data['decisionUsableAt']).toEqual({
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(infoOf(result.state).deliveredSignals?.[ref]?.topic).toBe('weather');
    expect(infoOf(result.state).weatherSignalRequests ?? []).toHaveLength(0);
  });
});

describe('PW-18 a zero-owner-hour read ignores the owner-hours cap', () => {
  test('positive: 17 logged hours still allows the paid weather read', async () => {
    const baseState = rich(await base());
    const loaded: FarmState = {
      ...baseState,
      extendedSystems: {
        ...baseState.extendedSystems,
        infoNetwork: {
          ...infoOf(baseState),
          adviceOwnerHoursToday: 18,
        },
      },
    };
    const paid = invoke('get_advice', loaded, {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    expect(paid.code).toBe('OK');
    const free = invoke('get_advice', loaded, {
      source: 'extension_bulletin',
      topic: 'weather',
    });
    expect(free.code).toBe('NO_OPERATOR');
  });
});

describe('PW-19 published frostGate matches the harvest gate', () => {
  test('positive: a gated paid frost read equals the harvest FROST_RISK verdict', async () => {
    let matched = false;
    for (let day = 1; day <= 365 && !matched; day += 1) {
      const state = harvestable(rich(await base()));
      const dayState: FarmState = {
        ...state,
        clock: clockAtTick((day - 1) * 4),
      };
      const read = invoke('get_advice', dayState, {
        source: 'paid_weather_service',
        topic: 'frost',
        field_id: state.fields[0]!.id,
      });
      expect(read.code).toBe('OK');
      const data = dataOf(read);
      if (data['frostGate'] === true) {
        matched = true;
        expect(data['cropId']).toBe('potato');
        const order = createOperationWorkOrder(read.state, 'harvest', {
          fieldId: state.fields[0]!.id,
        });
        expect(order.code).toBe('FROST_RISK');
      }
    }
    expect(matched).toBe(true);
  });
});

describe('PW-21 same-day dedupe survives more than 24 keys', () => {
  test('positive: the 25th+ read cannot re-bill the first pair', async () => {
    let state = rich(await base());
    state = subscribe(state, 'market_news');
    state = subscribe(state, 'advisory_desk');
    const topics = [
      'price',
      'yield',
      'basis',
      'hta',
      'supply_shock',
      'buyer_reputation',
      'weather',
      'heat',
      'cold',
      'storm',
      'frost',
      'equipment',
    ];
    const pairs: [string, string][] = [];
    for (const topic of topics) pairs.push(['market_analyst', topic]);
    for (const topic of topics) pairs.push(['equipment_dealer', topic]);
    pairs.push(['paid_weather_service', 'weather']);
    for (const [source, topic] of pairs) {
      const result = invoke('get_advice', state, { source, topic });
      expect(result.code).toBe('OK');
      state = result.state;
    }
    expect(infoOf(state).adviceRequestKeys?.length).toBeGreaterThan(24);
    const before = state.ledger.postings.length;
    const again = invoke('get_advice', state, {
      source: pairs[0]![0],
      topic: pairs[0]![1],
    });
    expect(again.code).toBe('DUPLICATE_ADVICE_REQUEST');
    expect(again.state.ledger.postings.length).toBe(before);
  });
});

describe('PW-02 free weather sources stage decision signals', () => {
  test('positive: extension_bulletin stages and delivers a frost signal', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'extension_bulletin',
      topic: 'frost',
    });
    expect(result.code).toBe('OK');
    const ref = dataOf(result)['signalRef'] as string;
    expect(typeof ref).toBe('string');
    expect(infoOf(result.state).weatherSignalRequests ?? []).toHaveLength(1);
    const delivered = advanceAdviceNight(
      result.state,
      clockAtTick((result.state.clock.day + 2) * 4),
    );
    expect(
      delivered.extendedSystems?.infoNetwork?.deliveredSignals?.[ref]?.topic,
    ).toBe('frost');
  });
});

describe('PW-22 ignored keys are echoed', () => {
  test('positive: supplied herd_id is echoed without changing behaviour', async () => {
    const state = rich(await base());
    const result = invoke('get_advice', state, {
      source: 'paid_weather_service',
      topic: 'weather',
      herd_id: 'herd-1',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toEqual({ herd_id: 'herd-1' });
  });
});
