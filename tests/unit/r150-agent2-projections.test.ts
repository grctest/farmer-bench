/** Round-150 agent-2 sweep: Sclerotinia pressure on the field observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function dryBeanState(infectionPressure: number, leafWetnessHours: number) {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starter field');
  const stand = {
    ...createCropStand({
      cropId: 'dry_bean',
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 60,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 2200,
        harvestCostCentsPerUnit: 300,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    infectionPressure,
    leafWetnessHours,
  };
  return {
    ...base,
    fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
  };
}

describe('field sclerotinia pressure', () => {
  test('publishes the wetness-shaped pressure percent for a host crop', () => {
    const observation = buildObservation(
      dryBeanState(0.6, 12) as never,
      {},
    );
    const pct = (
      observation.fields[0] as
        | { sclerotiniaPressurePct?: number }
        | undefined
    )?.sclerotiniaPressurePct;
    expect(pct).toBe(60);
  });

  test('omits the pressure for a non-host crop', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const stand = createCropStand({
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
    const observation = buildObservation(
      {
        ...base,
        fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
      } as never,
      {},
    );
    const pct = (
      observation.fields[0] as
        | { sclerotiniaPressurePct?: number }
        | undefined
    )?.sclerotiniaPressurePct;
    expect(pct).toBeUndefined();
  });
});
