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
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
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
  test('positive: a fresh paid frost read refuses harvest with read attribution', async () => {
    const state = withReads(harvestable(rich(await base())), [frostRead()]);
    const result = createOperationWorkOrder(state, 'harvest', {
      fieldId: state.fields[0]!.id,
    });
    expect(result.code).toBe('FROST_RISK');
    expect(dataOf(result)['adviceReadId']).toBe(FROST_READ_ID);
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

  test('negative: a run with no seam publishes no phantom info view', async () => {
    const observation = buildObservation(rich(await base()), { seed: SEED });
    expect(observation.info).toBeUndefined();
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
