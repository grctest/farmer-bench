/**
 * IPM-03: pest advice pressure comes from accumulated stand degree-days, and a
 * persisted infection pressure prices only disease profiles.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PEST_PROFILES } from '../../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  fieldWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { pestEpidemiologyAdvice } from '../../../src/farmbench/tools/registry/field-work-advisory.ts';

// @lat: [[unit-root#Top-level tests#pest-weed-gates]]
const catalog = await loadCatalogBundle();
const SEED = 'pest-advisory-pressure';

describe('IPM-03 advisory pressure basis', () => {
  test('persisted infection pressure prices only disease profiles', () => {
    const state = buildStartingState(catalog);
    const weather = fieldWeather(
      weatherForRunDay({
        seed: SEED,
        climate: state.climate,
        yearIndex: 0,
        day: 150,
      }),
      SEED,
      'F-001',
      150,
    );
    const diseaseProfile = Object.values(PEST_PROFILES).find(
      (profile) => profile.kind === 'disease',
    );
    if (diseaseProfile === undefined) throw new Error('no disease profile');
    const disease = pestEpidemiologyAdvice({
      profile: diseaseProfile,
      fieldId: 'F-001',
      cropId: 'corn',
      stand: { stage: 'vegetative', gddAccrued: 0, infectionPressure: 0.9 },
      weather,
      quality: 0.9,
      seed: SEED,
      state,
    });
    expect(disease.pressureSource).toBe('persisted_infection');
    const insectProfile =
      Object.values(PEST_PROFILES).find(
        (profile) => profile.kind === 'insect',
      ) ?? Object.values(PEST_PROFILES)[0];
    if (insectProfile === undefined) throw new Error('no pest profile');
    const insect = pestEpidemiologyAdvice({
      profile: insectProfile,
      fieldId: 'F-001',
      cropId: 'corn',
      stand: { stage: 'vegetative', gddAccrued: 0, infectionPressure: 0.9 },
      weather,
      quality: 0.9,
      seed: SEED,
      state,
    });
    // A persisted disease quantity never raises an insect profile.
    expect(insect.pressureSource).toBe('degree_day');
  });

  test('pressure reads accumulated GDD, not one day of degree-days', () => {
    const state = buildStartingState(catalog);
    const weather = fieldWeather(
      weatherForRunDay({
        seed: SEED,
        climate: state.climate,
        yearIndex: 0,
        day: 150,
      }),
      SEED,
      'F-001',
      150,
    );
    const profile = Object.values(PEST_PROFILES)[0];
    if (profile === undefined) throw new Error('no pest profile');
    const cold = pestEpidemiologyAdvice({
      profile,
      fieldId: 'F-001',
      cropId: 'corn',
      stand: { stage: 'vegetative', gddAccrued: 0 },
      weather,
      quality: 1,
      seed: SEED,
      state,
    });
    const warm = pestEpidemiologyAdvice({
      profile,
      fieldId: 'F-001',
      cropId: 'corn',
      stand: {
        stage: 'vegetative',
        gddAccrued: profile.degreeDayThreshold,
      },
      weather,
      quality: 1,
      seed: SEED,
      state,
    });
    expect(cold.accumulatedDegreeDays).toBe(0);
    expect(warm.degreeDayShare).toBeCloseTo(1, 6);
    expect(warm.degreeDayShare).toBeGreaterThan(cold.degreeDayShare);
    // The one-day reading is still disclosed, separately.
    expect(warm.todayDegreeDays).toBe(cold.todayDegreeDays);
  });
});
