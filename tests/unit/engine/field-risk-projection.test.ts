import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

describe('field risk projection', () => {
  test('publishes the same-mode resistance read for every field', () => {
    const observation = buildObservation(base);
    expect(observation.fields[0]?.fieldRisk?.resistanceRisk).toEqual({
      sameModeResistance: 0,
      warn: false,
      trip: false,
    });
    expect(observation.fields[0]?.fieldRisk?.thresholdStatus).toBeUndefined();
  });

  test('publishes pest threshold status from a scouted pressure', () => {
    const first = base.fields[0]!;
    const field = {
      ...first,
      cropStand: {
        ...(first.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
      },
      scoutingHistory: [
        {
          id: 'S-1',
          yearIndex: 0,
          day: 1,
          focus: 'pest',
          pressure: 0.6,
          uncertainty: 0.1,
          source: 'walk',
        },
      ],
    } as FarmState['fields'][number];
    const observation = buildObservation({ ...base, fields: [field] });
    const status = observation.fields[0]?.fieldRisk?.thresholdStatus;
    expect(status).toBeDefined();
    expect(status?.pressure).toBeGreaterThan(0);
    expect(status?.threshold).toBeGreaterThan(0);
    expect(status?.status).toBe('above');
  });
});
