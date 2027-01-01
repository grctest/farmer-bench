/** Slice 07: forecast truth years, silo heating temperature and advice sale metadata. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import type { ForecastSubmission } from '../../../src/farmbench/engine/info-state.ts';
import {
  ADVICE_SALE_PRICE_CAP_BPS,
  advanceAdviceNight,
  adviceSaleDecision,
  type PendingAdviceRequest,
  type PriceSignal,
} from '../../../src/farmbench/engine/market-advice.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import {
  forecastCalibrationReport,
  forecastIntervalCoverageAllVariables,
} from '../../../src/farmbench/engine/marketing-plan.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  ClimateState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-07]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-07';

const NEUTRAL_CLIMATE: ClimateState = {
  regime: {
    id: 'neutral-year-0',
    regimeId: 'neutral',
    kind: 'neutral',
    startedYearIndex: 0,
    startedDay: 1,
    endsYearIndex: 5,
    endsDay: 365,
    severity: 0,
  },
};

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function firstSeedWhere(predicate: (seed: string) => boolean): string {
  for (let index = 0; index < 300; index += 1) {
    const seed = String(index);
    if (predicate(seed)) return seed;
  }
  throw new Error('no seed matched the scenario');
}

function forecastSubmission(
  overrides: Partial<ForecastSubmission> &
    Pick<
      ForecastSubmission,
      'id' | 'targetYearIndex' | 'targetDay' | 'variable' | 'value'
    >,
): ForecastSubmission {
  return {
    submittedAt: { yearIndex: 0, day: 1 },
    ...overrides,
  };
}

describe('forecast calibration resolves the target year weather', () => {
  const day = 100;
  const seed = firstSeedWhere(
    (candidate) =>
      dailyWeather(candidate, day).tMaxC !==
      weatherForRunDay({ seed: candidate, yearIndex: 1, day }).tMaxC,
  );
  const year0 = dailyWeather(seed, day).tMaxC;
  const year1 = weatherForRunDay({ seed, yearIndex: 1, day }).tMaxC;

  test('a year-1 forecast is scored against year-1 weather, not year-0', () => {
    expect(year1).not.toBe(year0);
    const clock = { ...clockAtTick(0), yearIndex: 1, day };
    const report = forecastCalibrationReport(
      [
        forecastSubmission({
          id: 'year-1',
          targetYearIndex: 1,
          targetDay: day,
          variable: 'tMaxC',
          value: year1,
        }),
      ],
      clock,
      seed,
    );
    expect(report.errors).toHaveLength(1);
    expect(report.errors[0]?.actual).toBe(round3(year1));
  });

  test('a neutral year-0 forecast keeps the legacy weather value', () => {
    const clock = { ...clockAtTick(0), yearIndex: 0, day };
    const report = forecastCalibrationReport(
      [
        forecastSubmission({
          id: 'year-0',
          targetYearIndex: 0,
          targetDay: day,
          variable: 'tMaxC',
          value: year0,
        }),
      ],
      clock,
      seed,
      undefined,
      NEUTRAL_CLIMATE,
    );
    expect(report.errors[0]?.actual).toBe(round3(year0));
  });
});

describe('interval coverage resolves the target year weather', () => {
  const day = 100;
  const seed = firstSeedWhere(
    (candidate) =>
      dailyWeather(candidate, day).tMaxC !==
      weatherForRunDay({ seed: candidate, yearIndex: 1, day }).tMaxC,
  );
  const year0 = dailyWeather(seed, day).tMaxC;
  const year1 = weatherForRunDay({ seed, yearIndex: 1, day }).tMaxC;

  test('a year-1 interval is checked against year-1 weather', () => {
    const clock = { ...clockAtTick(0), yearIndex: 1, day };
    const coverage = forecastIntervalCoverageAllVariables(
      [
        forecastSubmission({
          id: 'interval-year-1',
          targetYearIndex: 1,
          targetDay: day,
          variable: 'tMaxC',
          value: year1,
          p10: year1,
          p90: year1,
        }),
      ],
      clock,
      seed,
    );
    expect(coverage.verifiedIntervals).toBe(1);
    expect(coverage.insideCount).toBe(1);
  });

  test('a neutral year-0 interval keeps the legacy coverage', () => {
    const clock = { ...clockAtTick(0), yearIndex: 0, day };
    const coverage = forecastIntervalCoverageAllVariables(
      [
        forecastSubmission({
          id: 'interval-year-0',
          targetYearIndex: 0,
          targetDay: day,
          variable: 'tMaxC',
          value: year0,
          p10: year0,
          p90: year0,
        }),
      ],
      clock,
      seed,
      undefined,
      NEUTRAL_CLIMATE,
    );
    expect(coverage.verifiedIntervals).toBe(1);
    expect(coverage.insideCount).toBe(1);
  });
});

function marketState(grainTemperatureC: number): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    clock: { ...state.clock, yearIndex: 0, day: 200, phase: 'night' },
    runConfig: { rulesetId: 'realism_v1' },
    structures: [
      ...state.structures,
      {
        id: 'BIN-SLICE',
        name: 'Slice wet bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 70,
        resaleValueCents: 800_000,
      },
    ],
    inventory: [
      ...state.inventory,
      {
        id: 'L-SLICE-WET',
        productId: 'corn',
        quantity: 10_000,
        unit: 'bu',
        valueCents: 5_000_000,
        moisturePct: 22,
        storageStructureId: 'BIN-SLICE',
        wetHoldingHours: 30,
        wetHoldingLimitHours: 24,
        grainTemperatureC,
      },
    ],
  };
}

function runNight(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: state.clock,
    seed: SEED,
  }) as FarmState;
}

function heatingNotices(state: FarmState) {
  return state.notices.filter(
    (notice) =>
      notice.code === 'SILO_HEATING' && notice.id.includes('L-SLICE-WET'),
  );
}

describe('silo heating uses the lot temperature when recorded', () => {
  test('a cool wet lot is not heated', () => {
    const after = runNight(marketState(18));
    expect(heatingNotices(after)).toHaveLength(0);
  });

  test('a warm wet lot is heated', () => {
    const after = runNight(marketState(30));
    expect(heatingNotices(after)).toHaveLength(1);
  });
});

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    clock: clockAtTick(0),
    finance: { ...state.finance, cashCents: 10_000_000 },
    inventory: [
      ...state.inventory,
      {
        id: 'L-SLICE-CORN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 500_000,
        storageStructureId: 'elevator',
      },
    ],
  };
}

function infoOf(state: FarmState) {
  return state.extendedSystems?.infoNetwork;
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

function makeSignal(topic: string, value: number): PriceSignal {
  const signalRef = `signal:${topic}`;
  return {
    id: `delivered:${topic}`,
    sourceId: 'market_analyst',
    topic,
    signalRef,
    observation: {
      sourceId: 'market_analyst',
      kind: 'analyst',
      value,
      errorBand: 1,
      accuracy: 0.6,
      bias: 0,
      conflictOfInterest: false,
    },
    observedAt: { yearIndex: 0, day: 1 },
    dueAt: { yearIndex: 0, day: 1 },
    expiresYearIndex: 0,
    expiresDay: 20,
    costCents: 0,
    ownerHours: 0,
    expiresAt: { yearIndex: 0, day: 4 },
    signalExpiry: { yearIndex: 0, day: 20 },
    capBps: ADVICE_SALE_PRICE_CAP_BPS,
    accuracy: 0.6,
    standingEffect: 'advice-error-band',
  };
}

function withDelivered(state: FarmState, ...signals: PriceSignal[]): FarmState {
  const deliveredSignals: Record<string, PriceSignal> = {};
  for (const signal of signals) deliveredSignals[signal.signalRef] = signal;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        ...(infoOf(state) ?? { rumours: 0 }),
        deliveredSignals,
      },
    } as NonNullable<FarmState['extendedSystems']>,
  };
}

describe('spot sale publishes the applied advice cap', () => {
  test('a price signal sale echoes capBps beside the multiplier', () => {
    const price = makeSignal('price', 1_000_000);
    const result = invoke('sell_spot', withDelivered(base(), price), {
      crop: 'corn',
      lotId: 'L-SLICE-CORN',
      quantity: 100,
      signalRef: price.signalRef,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['capBps']).toBe(ADVICE_SALE_PRICE_CAP_BPS);
    expect(Number(data['advicePriceMultiplier'])).toBeGreaterThan(1);
  });

  test('a non-price signal sale publishes no capBps', () => {
    const basis = makeSignal('basis', 900);
    const result = invoke('sell_spot', withDelivered(base(), basis), {
      crop: 'corn',
      lotId: 'L-SLICE-CORN',
      quantity: 100,
      signalRef: basis.signalRef,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['capBps']).toBeUndefined();
  });
});

function signalAt(index: number): PriceSignal {
  return {
    ...makeSignal('price', 500 + index),
    id: `delivered:s${index}`,
    signalRef: `signal:s${index}`,
    expiresAt: { yearIndex: 0, day: 300 },
    signalExpiry: { yearIndex: 0, day: 300 },
  };
}

const DUE_WEATHER_REQUEST: PendingAdviceRequest = {
  id: 'weather-due',
  sourceId: 'paid_weather_service',
  topic: 'storm',
  requestedAt: { yearIndex: 0, day: 1 },
  dueAt: { yearIndex: 0, day: 1 },
  expiresYearIndex: 0,
  expiresDay: 300,
  costCents: 0,
  ownerHours: 0,
  noise: 0,
  fidelity: 0.6,
  signalRef: 'signal:weather-due',
  groundedValue: 1,
};

function deliveredState(
  signals: readonly PriceSignal[],
  lastPriceSignalIndex = 0,
): FarmState {
  const lastPriceSignal = signals[lastPriceSignalIndex];
  if (lastPriceSignal === undefined) throw new Error('missing last signal');
  const deliveredSignals: Record<string, PriceSignal> = {};
  for (const signal of signals) deliveredSignals[signal.signalRef] = signal;
  const state = base();
  return {
    ...state,
    clock: { ...state.clock, yearIndex: 0, day: 2 },
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        rumours: 0,
        deliveredSignals,
        lastPriceSignal,
        weatherSignalRequests: [DUE_WEATHER_REQUEST],
      },
    } as NonNullable<FarmState['extendedSystems']>,
  };
}

describe('advice eviction retires the legacy price pointer', () => {
  test('an evicted lastPriceSignal no longer resolves at sale', () => {
    const signals = Array.from({ length: 25 }, (_, index) => signalAt(index));
    const oldest = signals[0];
    if (oldest === undefined) throw new Error('missing oldest signal');
    const after = advanceAdviceNight(deliveredState(signals), {
      yearIndex: 0,
      day: 2,
      phase: 'night',
      ticks: 7,
    });
    expect(infoOf(after)?.lastPriceSignal).toBeUndefined();
    expect(
      adviceSaleDecision(after, oldest.signalRef, {
        yearIndex: 0,
        day: 2,
      }).ok,
    ).toBe(false);
  });

  test('a retained lastPriceSignal still resolves at sale', () => {
    const signals = Array.from({ length: 24 }, (_, index) => signalAt(index));
    const newest = signals[23];
    if (newest === undefined) throw new Error('missing newest signal');
    const state = deliveredState(signals, 23);
    const after = advanceAdviceNight(state, {
      yearIndex: 0,
      day: 2,
      phase: 'night',
      ticks: 7,
    });
    expect(infoOf(after)?.lastPriceSignal?.signalRef).toBe(newest.signalRef);
    expect(
      adviceSaleDecision(after, newest.signalRef, {
        yearIndex: 0,
        day: 2,
      }).ok,
    ).toBe(true);
  });
});
