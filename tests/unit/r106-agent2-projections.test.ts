/** Round-106 agent-2 sweep: barley Fusarium/DON risk on the harvest explain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function barleyState(infectionPressure: number, leafWetnessHours: number) {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starter field');
  const stand = {
    ...createCropStand({
      cropId: 'barley',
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
    infectionPressure,
    leafWetnessHours,
  };
  return {
    ...base,
    fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
  };
}

describe('barley DON risk on the harvest explain', () => {
  test('publishes the wet-head disease pressure as donRiskPct', () => {
    const observation = buildObservation(
      barleyState(0.6, 30) as never,
      {},
    );
    const explain = (
      observation.fields[0] as
        | { explain?: { donRiskPct?: number } }
        | undefined
    )?.explain;
    expect(explain?.donRiskPct).toBe(60);
  });

  test('scales by leaf-wetness share against the profile threshold', () => {
    const observation = buildObservation(
      barleyState(0.8, 7.5) as never,
      {},
    );
    const explain = (
      observation.fields[0] as
        | { explain?: { donRiskPct?: number } }
        | undefined
    )?.explain;
    expect(explain?.donRiskPct).toBe(40);
  });
});
