/** Round-54c agent-2 sweep: harvest quality haircut projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { harvestReadiness } from '../../src/_astro/src/game/crop-plan.ts';

const catalog = await loadCatalogBundle();

function cornStand() {
  return createCropStand({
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
  });
}

describe('harvest quality haircut', () => {
  test('publishes the value factor and the crop card readiness reads it', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      fields: [
        { ...field, cropStand: cornStand() },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          explain?: {
            harvestHaircut?: {
              valueFactor: number;
              quantityFactor: number;
              haircutPct: number;
            };
          };
        }
      | undefined;
    expect(row?.explain?.harvestHaircut?.valueFactor).toBeGreaterThan(0);
    expect(row?.explain?.harvestHaircut?.haircutPct).toBeGreaterThanOrEqual(0);
    const readiness = harvestReadiness(row, undefined);
    expect(readiness.harvestHaircut?.valueFactor).toBe(
      row?.explain?.harvestHaircut?.valueFactor,
    );
  });
});
