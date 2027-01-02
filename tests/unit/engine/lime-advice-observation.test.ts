/** Lime advisory published on the field observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  applyLime,
  LIME_NEUTRAL_PH,
  PH_OPTIMAL_BAND,
} from '../../../src/farmbench/engine/soil.ts';
import { limeRecommendationTonsPerAcre } from '../../../src/farmbench/engine/soil-variable-rate.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#lime-advice-observation]]
const catalog = await loadCatalogBundle();

function withFirstFieldPh(state: FarmState, ph: number): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0 ? { ...field, soil: { ...field.soil, ph } } : field,
    ),
  };
}

function firstSource(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

function firstObserved(state: FarmState) {
  const field = buildObservation(state).fields[0];
  if (field === undefined) throw new Error('missing observed field');
  return field;
}

describe('lime advice on the field observation', () => {
  test('an acidic field carries the engine rate and the expected pH step', () => {
    const state = withFirstFieldPh(buildStartingState(catalog), 5.6);
    const source = firstSource(state);
    const advice = firstObserved(state).limeAdvice;
    expect(advice).toBeDefined();
    if (advice === undefined) return;
    expect(advice.ph).toBe(5.6);
    expect(advice.targetPh).toBe(LIME_NEUTRAL_PH);
    expect(advice.optimalBand).toEqual({
      min: PH_OPTIMAL_BAND.min,
      max: PH_OPTIMAL_BAND.max,
    });
    expect(advice.status).toBe('acidic');
    expect(advice.tonsPerAcre).toBe(
      limeRecommendationTonsPerAcre({
        ph: 5.6,
        targetPh: LIME_NEUTRAL_PH,
      }),
    );
    expect(advice.totalTons).toBe(
      Math.round(advice.tonsPerAcre * source.acres * 1000) / 1000,
    );
    // A default apply_lime is a surface pass: it credits 30% of the rate, so
    // the published expected step is the surface one, with the incorporated
    // step published alongside it.
    const surfaceExpectedPh = applyLime(
      source.soil,
      advice.tonsPerAcre * 0.3,
    ).ph;
    expect(advice.expectedPh).toBe(Math.round(surfaceExpectedPh * 100) / 100);
    expect(advice.expectedPhDelta).toBe(
      Math.round((surfaceExpectedPh - 5.6) * 1000) / 1000,
    );
    expect(advice.expectedPhDelta).toBeGreaterThan(0);
    const incorporatedPh = applyLime(source.soil, advice.tonsPerAcre).ph;
    expect(advice.incorporatedExpectedPh).toBe(
      Math.round(incorporatedPh * 100) / 100,
    );
    expect(advice.incorporatedExpectedPhDelta).toBe(
      Math.round((incorporatedPh - 5.6) * 1000) / 1000,
    );
    expect(advice.incorporationRequired).toBe(true);
    expect(advice.settlementInput).toBe(false);
  });

  test('a field inside the band is marked skip with no recommended rate', () => {
    const state = withFirstFieldPh(buildStartingState(catalog), 6.5);
    const advice = firstObserved(state).limeAdvice;
    expect(advice?.status).toBe('in-band');
    expect(advice?.tonsPerAcre).toBe(0);
    expect(advice?.recommendation).toBe('none');
    expect(advice?.expectedPhDelta).toBe(0);
  });

  test('a field at the ceiling gets no rate and no expected step', () => {
    const state = withFirstFieldPh(buildStartingState(catalog), 7.2);
    const advice = firstObserved(state).limeAdvice;
    expect(advice?.status).toBe('at-ceiling');
    expect(advice?.tonsPerAcre).toBe(0);
    expect(advice?.expectedPhDelta).toBe(0);
  });
});
