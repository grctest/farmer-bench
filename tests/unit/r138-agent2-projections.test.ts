/** Round-138 agent-2 sweep: GDD demand curve on the field observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function cornState() {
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
  return {
    ...base,
    fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
  };
}

describe('field GDD demand curve', () => {
  test('publishes stage thresholds and the calibrated daily demand', () => {
    const observation = buildObservation(cornState() as never, {});
    const curve = (
      observation.fields[0] as
        | {
            gddCurve?: {
              targetGdd: number;
              accruedGdd: number;
              dailyDemandGdd?: number;
              stages: readonly {
                stage: string;
                fraction: number;
                gdd: number;
              }[];
            };
          }
        | undefined
    )?.gddCurve;
    expect(curve?.targetGdd).toBe(1425);
    expect(curve?.dailyDemandGdd).toBe(12);
    expect(curve?.stages.length).toBeGreaterThan(0);
    const flowering = curve?.stages.find((stage) => stage.stage === 'flowering');
    expect(flowering?.fraction).toBe(0.5);
    expect(flowering?.gdd).toBe(712.5);
  });

  test('omits the curve when no stand is planted', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation(base, {});
    const curve = (
      observation.fields[0] as { gddCurve?: unknown } | undefined
    )?.gddCurve;
    expect(curve).toBeUndefined();
  });
});
