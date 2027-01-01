import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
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
      resistanceTrajectory: [0.1, 0.2, 0.3],
    });
    expect(observation.fields[0]?.fieldRisk?.thresholdStatus).toBeUndefined();
  });

  test('publishes pest threshold status from a scouted pressure', () => {
    const first = base.fields[0]!;
    const field = {
      ...first,
      cropStand: {
        ...createCropStand({
          cropId: 'corn',
          baseTempC: 10,
          gddTarget: 1425,
          plantingDay: 60,
          plantingYear: 0,
          populationFactor: 1,
          seedQuality: 1,
          soilClassMultiplier: 1,
          plantingFitness: 1,
          yieldPotentialPerAcre: 200,
          yieldUnit: 'bu',
          valuation: {
            kind: 'annual',
            referencePriceCentsPerUnit: 460,
            harvestCostCentsPerUnit: 92,
            expectedCutsPerYear: 1,
            standLifeYears: 1,
            establishmentCostCentsPerAcre: 0,
          },
        }),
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
