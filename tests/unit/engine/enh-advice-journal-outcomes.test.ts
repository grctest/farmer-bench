/**
 * Wave A P-05-6: an advice entry carries source, confidence, age and the
 * resolved outcome the engine recorded; multi-season projections are labelled
 * forecasts and no accuracy is computed by a surface.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  adviceConfidenceLabel,
  MAX_RESOLVED_FORECAST_OUTCOMES,
  resolvedForecastOutcomes,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-advice-journal-outcomes]]
const catalog = await loadCatalogBundle();
const SEED = 'wave-a-advice-journal';

type Forecast = NonNullable<FarmState['forecasts']>[number];

const RESOLVED_FORECAST: Forecast = {
  id: 'FC-1',
  topic: 'price',
  subjectId: 'corn',
  yearIndex: 0,
  day: 2,
  horizonDays: 3,
  forecastValue: 480,
  p10: 450,
  p90: 510,
  resolvedYearIndex: 0,
  resolvedDay: 5,
  realizedValue: 490,
  error: -10,
};

function withJournal(
  state: FarmState,
  forecasts: readonly Forecast[],
): FarmState {
  return {
    ...state,
    forecasts,
    extendedSystems: {
      ...state.extendedSystems,
      infoNetwork: {
        ...(state.extendedSystems?.infoNetwork ?? {}),
        adviceReads: [
          {
            id: 'AR-1',
            sourceId: 'extension_bulletin',
            topic: 'price',
            value: 500,
            errorBand: 25,
            observedAt: { yearIndex: 0, day: 1 },
            expiresAt: { yearIndex: 0, day: 30 },
          },
        ],
      },
    },
  } as FarmState;
}

describe('P-05-6 sensor confidence and advice tracking', () => {
  test('the journal renders resolved outcomes from engine records', () => {
    const state = withJournal(buildStartingState(catalog), [RESOLVED_FORECAST]);
    const observation = buildObservation(state, { seed: SEED });
    const read = observation.info?.adviceReads[0];
    expect(read).toBeDefined();
    expect(read?.sourceId).toBe('extension_bulletin');
    expect(read?.ageDays).toBe(Math.max(0, state.clock.day - 1));
    expect(read?.confidence).toEqual({
      accuracy: 0.78,
      bias: 0.02,
      label: adviceConfidenceLabel(0.78),
    });
    expect(read?.confidence.label).toBe('medium');
    expect(read?.outcomeToDate).toMatchObject({
      forecastId: 'FC-1',
      topic: 'price',
      realizedValue: 490,
      error: -10,
      intervalHit: true,
      basis: 'persisted-state',
      settlementInput: false,
    });
    // Outcome-to-date is the record, not a score: no accuracy is derived.
    expect(
      (read?.outcomeToDate as Record<string, unknown> | undefined)?.[
        'accuracy'
      ],
    ).toBeUndefined();
  });

  test('an unresolved forecast leaves the advice entry without an outcome', () => {
    const unresolved: Forecast = {
      id: 'FC-2',
      topic: 'price',
      subjectId: 'corn',
      yearIndex: 0,
      day: 2,
      horizonDays: 3,
      forecastValue: 480,
      p10: 450,
      p90: 510,
    };
    const state = withJournal(buildStartingState(catalog), [unresolved]);
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.info?.adviceReads[0]?.outcomeToDate).toBeUndefined();
  });

  test('resolved outcomes are bounded and id-sorted', () => {
    const many = Array.from(
      { length: MAX_RESOLVED_FORECAST_OUTCOMES + 4 },
      (_unused, index): Forecast => ({
        ...RESOLVED_FORECAST,
        id: `FC-${String(MAX_RESOLVED_FORECAST_OUTCOMES + 4 - index).padStart(2, '0')}`,
      }),
    );
    const outcomes = resolvedForecastOutcomes(many);
    expect(outcomes).toHaveLength(MAX_RESOLVED_FORECAST_OUTCOMES);
    const ids = outcomes.map((outcome) => outcome.forecastId);
    expect(ids).toEqual([...ids].sort());
  });

  test('a multi-season projection is labelled a forecast', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const observation = buildObservation(
      {
        ...state,
        fields: [{ ...field, weedSeedbank: 0.8 }, ...state.fields.slice(1)],
      },
      { seed: SEED },
    );
    const projection = observation.alerts.find(
      (alert) => alert.id === `weed_projection:${field.id}:seedbank`,
    );
    expect(projection).toBeDefined();
    expect(projection?.data?.['forecast']).toBe(true);
    expect(projection?.data?.['projectionSeasons']).toBe(1);
    expect(projection?.data?.['forecastLabel']).toBe('next-season forecast');
    expect(projection?.data?.['settlementInput']).toBe(false);
  });
});
