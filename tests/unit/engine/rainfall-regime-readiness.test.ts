/** Readiness regression tests for the rainfall-regime farmer lens. */
// @lat: [[weather#Weather and climate#Daily weather]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  AMES_ANCHOR,
  WET_DRY_MARKOV,
  wetDayStationaryProbability,
} from '../../../src/farmbench/engine/calibrated-weather.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  forecastBandDay,
  publishedForecastBand,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  forecastWeather,
  forecastWeatherWithConfidence,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const catalog = await loadCatalogBundle();

function forcedClimate(
  kind: 'neutral' | 'drought' | 'wet',
): NonNullable<FarmState['climate']> {
  const shape =
    kind === 'drought'
      ? {
          regimeId: 'climate-drought',
          precipitationMultiplier: 0.7,
          temperatureDeltaC: 1.5,
          growingSeasonShiftDays: -7,
        }
      : kind === 'wet'
        ? {
            regimeId: 'climate-wet',
            precipitationMultiplier: 1.35,
            temperatureDeltaC: -0.5,
            growingSeasonShiftDays: 5,
          }
        : {
            regimeId: 'climate-normal',
            precipitationMultiplier: 1,
            temperatureDeltaC: 0,
            growingSeasonShiftDays: 0,
          };
  return {
    regime: {
      id: `CLIMATE-TEST-${kind.toUpperCase()}`,
      regimeId: shape.regimeId,
      kind,
      startedYearIndex: 0,
      startedDay: 1,
      endsYearIndex: 0,
      endsDay: 365,
      severity: 1,
      precipitationMultiplier: shape.precipitationMultiplier,
      temperatureDeltaC: shape.temperatureDeltaC,
      growingSeasonShiftDays: shape.growingSeasonShiftDays,
    },
    lastUpdateYearIndex: 0,
    lastUpdateDay: 1,
  };
}

describe('rainfall-regime readiness', () => {
  test('F-05: wet/dry Markov is persistent and near the Ames wet-day anchor', () => {
    expect(WET_DRY_MARKOV.MAM.wetAfterWet).toBeGreaterThan(
      WET_DRY_MARKOV.MAM.wetAfterDry,
    );
    expect(WET_DRY_MARKOV.JJA.wetAfterWet).toBeGreaterThan(
      WET_DRY_MARKOV.JJA.wetAfterDry,
    );
    const annualWetDays =
      92 * wetDayStationaryProbability('MAM') +
      92 * wetDayStationaryProbability('JJA') +
      91 * wetDayStationaryProbability('SON') +
      90 * wetDayStationaryProbability('DJF');
    expect(annualWetDays).toBeGreaterThan(AMES_ANCHOR.wetDaysPerYear * 0.85);
    expect(annualWetDays).toBeLessThan(AMES_ANCHOR.wetDaysPerYear * 1.05);
  });

  test('F-01: drought forecast follows the regime-aware truth, not the normal path', () => {
    const seed = 'rainfall-forecast-seed';
    const drought = forcedClimate('drought');
    const neutral = forcedClimate('neutral');
    const options = (climate: NonNullable<FarmState['climate']>) => ({
      climate,
      yearIndex: 0,
    });
    const targetDay = (() => {
      for (let day = 1; day <= 365; day += 1) {
        const wetNeutral = weatherForRunDay({
          seed,
          climate: neutral,
          yearIndex: 0,
          day,
        });
        const wetDrought = weatherForRunDay({
          seed,
          climate: drought,
          yearIndex: 0,
          day,
        });
        if (
          wetNeutral.precipMm > 0 &&
          wetDrought.precipMm < wetNeutral.precipMm
        ) {
          return day;
        }
      }
      throw new Error('no differing regime day');
    })();
    const droughtTruth = weatherForRunDay({
      seed,
      climate: drought,
      yearIndex: 0,
      day: targetDay,
    });
    const neutralTruth = weatherForRunDay({
      seed,
      climate: neutral,
      yearIndex: 0,
      day: targetDay,
    });
    const droughtForecast = forecastWeather(
      seed,
      targetDay,
      0,
      targetDay,
      options(drought),
    );
    const neutralForecast = forecastWeather(
      seed,
      targetDay,
      0,
      targetDay,
      options(neutral),
    );
    expect(droughtTruth.precipMm).toBeLessThan(neutralTruth.precipMm);
    expect(droughtForecast.precipMm).toBeLessThan(neutralForecast.precipMm);
    expect(
      Math.abs(droughtForecast.precipMm - droughtTruth.precipMm),
    ).toBeLessThan(6);
    const withConfidence = forecastWeatherWithConfidence(
      seed,
      targetDay,
      0,
      targetDay,
      options(drought),
    );
    expect(withConfidence.point.isWetDay).toBe(droughtTruth.isWetDay);
    expect(withConfidence.point.meteorologicalSeason).toBe(
      droughtTruth.meteorologicalSeason,
    );
  });

  test('F-07: published forecast bands carry wet/dry state and streaks', () => {
    const band = forecastBandDay({
      seed: 'band-seed',
      targetDay: 200,
      horizonDays: 1,
      issuedDay: 199,
      field: { climate: forcedClimate('drought'), yearIndex: 0 },
    });
    expect(typeof band.isWetDay).toBe('boolean');
    expect(typeof band.pWetTomorrow).toBe('number');
    expect(typeof band.wetStreakDays).toBe('number');
    expect(typeof band.dryStreakDays).toBe('number');
    expect(band.meteorologicalSeason).toBeDefined();
    expect(
      publishedForecastBand(
        forecastWeatherWithConfidence('band-seed', 200, 1, 199, {
          climate: forcedClimate('drought'),
          yearIndex: 0,
        }),
      ).isWetDay,
    ).toBe(band.isWetDay);
  });

  test('F-02/F-06: get_climate reports opening regime and season anchor summary', async () => {
    const run = await createRun({ seed: 'seed-1' });
    const session = createSession(run);
    const climate = await invokeTool(session, 'get_climate', {});
    expect(climate.code).toBe('OK');
    const data = climate.data as {
      regime: { kind: string } | null;
      seasonSummary?: {
        seasonToDatePrecipMm: number;
        seasonAnchorGapMm: number;
        amesAnchorGapMm: number;
        anchorBasis: string;
        wetDaysToDate: number;
        wettestDrySpellDays: number;
        currentMeteorologicalSeason: string;
        regimeEndsDay: number | null;
        precipitationMultiplier: number | null;
        spellForecast: readonly { day: number; isWetDay: boolean }[];
      };
    };
    expect(data.regime).not.toBeNull();
    const summary = data.seasonSummary;
    expect(summary).toBeDefined();
    expect(summary?.anchorBasis).toBe('live-normal-805mm');
    expect(typeof summary?.seasonToDatePrecipMm).toBe('number');
    expect(typeof summary?.seasonAnchorGapMm).toBe('number');
    expect(typeof summary?.amesAnchorGapMm).toBe('number');
    expect(summary?.currentMeteorologicalSeason).toBe('MAM');
    expect(summary?.regimeEndsDay).not.toBeNull();
    expect(summary?.precipitationMultiplier).not.toBeNull();
    expect(summary?.spellForecast.length).toBe(7);
    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const weather = (
      observation.data as {
        weather?: {
          workWindowForecast?: {
            rainSaturationRisk?: { precipMmP90: number };
          }[];
        };
      }
    ).weather;
    expect(typeof weather?.workWindowForecast?.[0]?.rainSaturationRisk?.precipMmP90).toBe('number');
  });

  test('F-01/F-07: get_weather_forecast honours the active climate regime', async () => {
    const run = await createRun({ seed: 'seed-1' });
    const session = createSession(run);
    const state = buildStartingState(catalog);
    const tool = await import(
      '../../../src/farmbench/tools/registry/observe.ts'
    );
    const entry = tool.observeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_weather_forecast',
    );
    if (entry === undefined) throw new Error('get_weather_forecast missing');
    const droughtState: FarmState = {
      ...state,
      climate: forcedClimate('drought'),
    };
    const neutralState: FarmState = {
      ...state,
      climate: forcedClimate('neutral'),
    };
    const drought = entry.tool.invoke(
      droughtState,
      { days: 3 },
      { seed: 'seed-1', catalog },
    );
    const neutral = entry.tool.invoke(
      neutralState,
      { days: 3 },
      { seed: 'seed-1', catalog },
    );
    expect(drought.code).toBe('OK');
    expect(neutral.code).toBe('OK');
    const droughtRows = (
      drought.data as {
        forecasts: {
          point: {
            precipMm: number;
            isWetDay?: boolean;
            wetStreakDays?: number;
          };
        }[];
      }
    ).forecasts;
    const neutralRows = (
      neutral.data as {
        forecasts: { point: { precipMm: number } }[];
      }
    ).forecasts;
    expect(droughtRows[0]?.point.isWetDay).toBeDefined();
    expect(droughtRows[0]?.point.wetStreakDays).toBeDefined();
    expect(droughtRows[0]?.point.precipMm).toBeLessThan(
      neutralRows[0]?.point.precipMm ?? 0,
    );
    // Observation tool use keeps the session fresh too.
    const obs = await invokeTool(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
  });

  test('F-03: rainfall lens changes the climate regime, not soil N/P/K', () => {
    const spec = lensCounterfactualSpec('rainfall-regime-farmer');
    const state = buildStartingState(catalog);
    const careful = spec.transform(state, 'careful');
    const control = spec.transform(state, 'control');
    expect(careful.climate?.regime?.kind).toBe('wet');
    expect(control.climate?.regime?.kind).toBe('drought');
    expect(
      careful.climate?.regime?.precipitationMultiplier ?? 0,
    ).toBeGreaterThan(control.climate?.regime?.precipitationMultiplier ?? 0);
    const baseSoil = state.fields[0]?.soil;
    const carefulSoil = careful.fields[0]?.soil;
    const controlSoil = control.fields[0]?.soil;
    expect(carefulSoil?.nitrogenKgHa).toBe(baseSoil?.nitrogenKgHa);
    expect(carefulSoil?.phosphorusKgHa).toBe(baseSoil?.phosphorusKgHa);
    expect(carefulSoil?.potassiumKgHa).toBe(baseSoil?.potassiumKgHa);
    expect(carefulSoil?.organicMatterPct).toBe(baseSoil?.organicMatterPct);
    expect(controlSoil?.nitrogenKgHa).toBe(baseSoil?.nitrogenKgHa);
    expect(spec.seam.toLowerCase()).toContain('precipitation');
  });

  test('F-08: get_field_status publishes anchor gap and basis', async () => {
    const run = await createRun({ seed: 'seed-1' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase', {});
    const status = await invokeTool(session, 'get_field_status', {});
    expect(status.code).toBe('OK');
    const rows = (status.data as { fields: Record<string, unknown>[] }).fields;
    expect(rows.length).toBeGreaterThan(0);
    expect(typeof rows[0]?.['seasonAnchorGapMm']).toBe('number');
    expect(rows[0]?.['anchorBasis']).toBe('live-normal-805mm');
    expect(typeof rows[0]?.['amesAnchorGapMm']).toBe('number');
  });
});
