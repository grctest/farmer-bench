/** Round-68 agent-2 sweep: pest threshold identity and bands on field risk. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('field risk threshold status', () => {
  test('publishes pest identity, provisional flag and band thresholds', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const stand = {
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
      stage: 'vegetative' as const,
    };
    const state = {
      ...base,
      fields: [
        {
          ...field,
          cropStand: stand,
          scoutingHistory: [{ yearIndex: 0, day: 10, pressure: 0.5 }],
        },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          fieldRisk?: {
            thresholdStatus?: {
              profileId: string;
              profileName: string;
              kind: string;
              provisional: boolean;
              bands: { near: number; above: number };
            };
          };
        }
      | undefined;
    const status = row?.fieldRisk?.thresholdStatus;
    expect(status?.profileId).toBeDefined();
    expect(status?.profileName).toBeDefined();
    expect(status?.kind).toBeDefined();
    expect(typeof status?.provisional).toBe('boolean');
    expect(status?.bands.above).toBeGreaterThan(status?.bands.near ?? 0);
  });
});
