/** Regression tests for forecast-skill-auditor extra-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { ForecastSubmission } from '../../../src/farmbench/engine/info-state.ts';
import {
  FORECAST_SUBMISSION_LIMIT,
  forecastCalibrationReport,
  forecastIntervalCoverageAllVariables,
} from '../../../src/farmbench/engine/marketing-plan.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  ClimateState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  climateRegimeForYear,
  dailyWeather,
  forecastIntervalCoverage,
  forecastWeather,
  forecastWeatherWithConfidence,
  type WeatherForecastVariable,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = '1';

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

function submit(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('submit_forecast');
  if (tool === undefined) throw new Error('missing submit_forecast');
  return tool.invoke(state, args, { seed: SEED }) as {
    state: FarmState;
    code: string;
    data: Record<string, unknown>;
  };
}

function makeSubmission(
  overrides: Partial<ForecastSubmission> &
    Pick<ForecastSubmission, 'id' | 'variable' | 'value'>,
): ForecastSubmission {
  return {
    submittedAt: { yearIndex: 0, day: 1 },
    targetYearIndex: 0,
    targetDay: 3,
    ...overrides,
  };
}

// @lat: [[unit-engine#Engine unit tests#forecast-skill-auditor fixes]]
describe('F-01 regional forecasts use the active climate regime', () => {
  test('default regional forecast resolves through weatherForRunDay, not neutral dailyWeather', () => {
    expect(climateRegimeForYear(SEED, 0)).not.toBe('neutral');
    const day = 120;
    const regimeTruth = weatherForRunDay({
      seed: SEED,
      yearIndex: 0,
      day,
    }).tMaxC;
    const neutralTruth = dailyWeather(SEED, day).tMaxC;
    expect(regimeTruth).not.toBe(neutralTruth);
    const regimeForecast = forecastWeather(SEED, day, 0, day);
    const neutralForecast = forecastWeather(SEED, day, 0, day, {
      climate: NEUTRAL_CLIMATE,
      yearIndex: 0,
    });
    expect(regimeForecast.tMaxC).not.toBe(neutralForecast.tMaxC);
    const expectedDelta = Math.round((regimeTruth - neutralTruth) * 10) / 10;
    const observedDelta =
      Math.round((regimeForecast.tMaxC - neutralForecast.tMaxC) * 10) / 10;
    expect(observedDelta).toBe(expectedDelta);
  });

  test('seed-1 regional day-3 forecast tracks the run climate truth', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const wf = (await invokeTool(session, 'get_weather_forecast', {
      days: 3,
    })) as {
      code: string;
      data: {
        forecasts: {
          targetDay: number;
          point: { tMaxC: number };
          confidence: {
            tMaxC: { p10: number; p50: number; p90: number };
          };
        }[];
      };
    };
    expect(wf.code).toBe('OK');
    const day3 = wf.data.forecasts.find((entry) => entry.targetDay === 3);
    if (day3 === undefined) throw new Error('missing day-3 forecast');
    const truth = weatherForRunDay({
      seed: SEED,
      climate: run.state.climate,
      yearIndex: 0,
      day: 3,
    }).tMaxC;
    expect(Math.abs(day3.point.tMaxC - truth)).toBeLessThan(3);
    expect(day3.confidence.tMaxC.p10).toBeLessThanOrEqual(day3.point.tMaxC);
    expect(day3.point.tMaxC).toBeLessThanOrEqual(day3.confidence.tMaxC.p90);
  });

  test('seed-1 regional band coverage matches the nominal 80% band', () => {
    let covered = 0;
    let total = 0;
    for (let day = 20; day <= 60; day += 1) {
      const forecast = forecastWeatherWithConfidence(SEED, day, 1, day - 1);
      const truth = weatherForRunDay({
        seed: SEED,
        yearIndex: 0,
        day,
      }).tMaxC;
      const interval = forecast.confidence.tMaxC;
      total += 1;
      if (truth >= interval.p10 && truth <= interval.p90) covered += 1;
    }
    const coverage = covered / total;
    expect(coverage).toBeGreaterThan(0.65);
    expect(coverage).toBeLessThan(0.95);
  });
});

describe('F-02 get_forecast_calibration accepts includeErrors', () => {
  test('the read schema exposes includeErrors and the call is accepted', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const cal = (await invokeTool(session, 'get_forecast_calibration', {
      includeErrors: true,
    })) as { code: string };
    expect(cal.code).toBe('OK');
    const tool = findTool('get_forecast_calibration');
    expect(tool?.inputSchema).toBeDefined();
    expect(JSON.stringify(tool?.inputSchema)).toContain('includeErrors');
  });
});

describe('F-03 interval coverage uses one truth basis', () => {
  test('legacy and all-variable coverage agree on the climate basis', () => {
    const clock = { ...clockAtTick(0), day: 2 };
    const submissions = [
      makeSubmission({
        id: 'FC-coverage',
        variable: 'tMaxC',
        value: 10.5,
        targetDay: 2,
        p10: 10,
        p90: 11,
      }),
    ];
    const neutralAll = forecastIntervalCoverageAllVariables(
      submissions,
      clock,
      SEED,
      undefined,
      NEUTRAL_CLIMATE,
    );
    const neutralLegacy = forecastIntervalCoverage(submissions, clock, SEED, {
      climate: NEUTRAL_CLIMATE,
    });
    expect(neutralAll.coverage).toBe(1);
    expect(neutralLegacy.coverage).toBe(neutralAll.coverage);
    // With no climate option the legacy path must resolve the year-0 regime
    // instead of falling back to the neutral generator.
    const regimeLegacy = forecastIntervalCoverage(submissions, clock, SEED);
    expect(regimeLegacy.coverage).toBe(0);
  });
});

describe('F-04 mixedUnits reflects distinct units', () => {
  test('two temperature variables are not mixed units', () => {
    const clock = { ...clockAtTick(0), day: 5 };
    const report = forecastCalibrationReport(
      [
        makeSubmission({ id: 'tmax', variable: 'tMaxC', value: 10 }),
        makeSubmission({ id: 'tmin', variable: 'tMinC', value: 5 }),
      ],
      clock,
      SEED,
    );
    expect(report.verified).toBe(2);
    expect(report.mixedUnits).toBe(false);
  });

  test('temperature and precipitation are mixed units', () => {
    const clock = { ...clockAtTick(0), day: 5 };
    const report = forecastCalibrationReport(
      [
        makeSubmission({ id: 'tmax', variable: 'tMaxC', value: 10 }),
        makeSubmission({ id: 'precip', variable: 'precipMm', value: 5 }),
      ],
      clock,
      SEED,
    );
    expect(report.mixedUnits).toBe(true);
  });

  test('prices in different crop units are mixed units', () => {
    const clock = { ...clockAtTick(0), day: 5 };
    const report = forecastCalibrationReport(
      [
        makeSubmission({
          id: 'corn',
          variable: 'price',
          value: 500,
          subjectId: 'corn',
        }),
        makeSubmission({
          id: 'flowers',
          variable: 'price',
          value: 650,
          subjectId: 'cut_flowers',
        }),
      ],
      clock,
      SEED,
      (subjectId) => (subjectId === 'corn' ? 500 : 650),
    );
    expect(report.verified).toBe(2);
    expect(report.mixedUnits).toBe(true);
  });
});

describe('F-05 submit_forecast pending count', () => {
  test('top-level pending equals calibration.pending', () => {
    let state = buildStartingState(catalog);
    const clock = { ...clockAtTick(0), day: 1 };
    state = { ...state, clock };
    const first = submit(state, {
      variable: 'tMaxC',
      targetDay: 2,
      value: 10,
    });
    expect(first.code).toBe('OK');
    state = first.state;
    const second = submit(state, {
      variable: 'tMaxC',
      targetDay: 3,
      value: 10,
    });
    expect(second.code).toBe('OK');
    const calibration = second.data['calibration'] as { pending: number };
    expect(second.data['pending']).toBe(calibration.pending);
    expect(calibration.pending).toBe(2);
  });
});

describe('F-06 forecast submission limit doc matches the constant', () => {
  test('lat.md documents the 400 limit', () => {
    expect(FORECAST_SUBMISSION_LIMIT).toBe(400);
    const doc = readFileSync(
      new URL('../../../lat.md/marketing-channels.md', import.meta.url),
      'utf8',
    );
    expect(doc).toContain('FORECAST_SUBMISSION_LIMIT]] (400)');
  });
});

describe('F-07 free-tier forecast bands keep variable identity', () => {
  test('coarsened get_weather_forecast confidence intervals carry variable', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const wf = (await invokeTool(session, 'get_weather_forecast', {
      days: 1,
    })) as {
      code: string;
      data: {
        bandDetail: string;
        forecasts: {
          confidence: Record<string, { variable?: string }>;
        }[];
      };
    };
    expect(wf.code).toBe('OK');
    expect(wf.data.bandDetail).toBe('coarse');
    const bands = wf.data.forecasts[0]?.confidence;
    if (bands === undefined) throw new Error('missing confidence bands');
    expect(bands['tMaxC']?.variable).toBe('tMaxC');
    expect(bands['tMinC']?.variable).toBe('tMinC');
    expect(bands['precipMm']?.variable).toBe('precipMm');
  });
});

describe('F-08 observation names submit_forecast', () => {
  test('weather and v6 forecast blocks expose submitForecastTool', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const obs = (await invokeTool(session, 'get_observation', {})) as {
      code: string;
      data: {
        weather: { submitForecastTool?: string };
        v6: { forecast: { submitForecastTool?: string } };
      };
    };
    expect(obs.code).toBe('OK');
    expect(obs.data.weather.submitForecastTool).toBe('submit_forecast');
    expect(obs.data.v6.forecast.submitForecastTool).toBe('submit_forecast');
    expect(JSON.stringify(obs.data)).toContain('submit_forecast');
  });
});

describe('F-09 weather interval variable type is distinct', () => {
  test('WeatherForecastVariable is exported with the weather-only members', () => {
    const variable: WeatherForecastVariable = 'tMaxC';
    expect(variable).toBe('tMaxC');
  });
});

describe('F-10 forecast ids stay unique after pruning', () => {
  test('a colliding sequence suffix is skipped', () => {
    let state = buildStartingState(catalog);
    const day = state.clock.day;
    const existing = makeSubmission({
      id: `FC-0-${day}-2`,
      variable: 'tMaxC',
      value: 10,
      targetDay: day + 1,
    });
    state = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          forecastSubmissions: [existing],
        },
      },
    };
    const result = submit(state, {
      variable: 'tMaxC',
      targetDay: day + 1,
      value: 10,
    });
    expect(result.code).toBe('OK');
    const submission = result.data['submission'] as { id: string };
    expect(submission.id).not.toBe(existing.id);
    expect(submission.id).toBe(`FC-0-${day}-3`);
  });
});
