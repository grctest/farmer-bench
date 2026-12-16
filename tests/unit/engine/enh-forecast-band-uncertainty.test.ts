/**
 * Wave A P-02-3: every decision-relevant weather projection publishes the
 * engine's central-80% band, and every forecast input is published so no UI
 * ever has to draw its own forecast.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  FORECAST_UNCERTAINTY_LABEL,
  publishedForecastBand,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#enh-forecast-band-uncertainty]]
const catalog = await loadCatalogBundle();
const SEED = 'wave-a-forecast-band';

/** Every variable the engine forecast carries; a surface must publish all. */
const ENGINE_FORECAST_VARIABLES = [
  'tMinC',
  'tMaxC',
  'precipMm',
  'et0Mm',
  'solarMj',
  'windMs',
  'relativeHumidityPct',
] as const;

function base(): FarmState {
  return buildStartingState(catalog);
}

describe('P-02-3 weather uncertainty is displayed', () => {
  test('the field outlook publishes all seven engine variables as bands', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const observation = buildObservation(state, { seed: SEED });
    const row = observation.fields.find(
      (candidate) => candidate.id === field.id,
    );
    const outlook = row?.weatherOutlook;
    if (outlook === undefined) throw new Error('missing weather outlook');
    const expected = forecastWeatherWithConfidence(
      SEED,
      state.clock.day,
      0,
      state.clock.day,
      {
        fieldId: field.id,
        profile: fieldWeatherProfileForField(field),
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: state.clock.yearIndex,
      },
    );
    expect(outlook.forecast.basis).toBe('advisory-forecast');
    expect(outlook.forecast.settlementInput).toBe(false);
    expect(outlook.forecast.band.uncertaintyLabel).toBe(
      FORECAST_UNCERTAINTY_LABEL,
    );
    expect(outlook.forecast.band).toEqual(publishedForecastBand(expected));
    for (const variable of ENGINE_FORECAST_VARIABLES) {
      const band = outlook.forecast.band[variable];
      expect(band, variable).toEqual({
        p10: expected.confidence[variable].p10,
        p50: expected.confidence[variable].p50,
        p90: expected.confidence[variable].p90,
      });
      expect(band.p10, variable).toBeLessThanOrEqual(band.p50);
      expect(band.p50, variable).toBeLessThanOrEqual(band.p90);
    }
  });

  test('the weather block publishes a bounded multi-day band outlook', () => {
    const state = base();
    const observation = buildObservation(state, { seed: SEED });
    const outlook = observation.weather?.forecastOutlook ?? [];
    expect(outlook.length).toBeGreaterThan(0);
    for (const day of outlook) {
      const expected = forecastWeatherWithConfidence(
        SEED,
        day.targetDay,
        day.horizonDays,
        state.clock.day,
        {
          yearIndex: state.clock.yearIndex,
          ...(state.climate === undefined ? {} : { climate: state.climate }),
        },
      );
      expect(day).toEqual(publishedForecastBand(expected));
      for (const variable of ENGINE_FORECAST_VARIABLES) {
        expect(day[variable], variable).toBeDefined();
      }
      // The accuracy/bias draw is shown only as the band label, never as a
      // bare accuracy number a surface could multiply by.
      const raw = day as unknown as Record<string, unknown>;
      expect(raw['accuracy']).toBeUndefined();
      expect(raw['bias']).toBeUndefined();
    }
  });

  test('the spray surface carries tomorrow band beside its verdict', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const observation = buildObservation(state, { seed: SEED });
    const row = observation.fields.find(
      (candidate) => candidate.id === field.id,
    );
    const band = row?.sprayStop?.forecastBand;
    expect(band).toBeDefined();
    const targetDay = Math.min(365, state.clock.day + 1);
    const expected = forecastWeatherWithConfidence(
      SEED,
      targetDay,
      targetDay - state.clock.day,
      state.clock.day,
      {
        fieldId: field.id,
        yearIndex: state.clock.yearIndex,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
      },
    );
    expect(band).toEqual(publishedForecastBand(expected));
    expect(band?.uncertaintyLabel).toBe(FORECAST_UNCERTAINTY_LABEL);
  });
});
