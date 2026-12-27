/** Round-48 agent-2 sweep: winter-wheat stage-hold projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  createCropStand,
  stageHoldForStand,
} from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function winterWheatStand(gdd: number, chillingHours: number) {
  return {
    ...createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 0,
      gddTarget: 1400,
      plantingDay: 250,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 90,
      yieldUnit: 'bu',
      vernalizationIncluded: true,
      vernalizationHours: chillingHours,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 600,
        harvestCostCentsPerUnit: 90,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    gddAccrued: gdd,
  };
}

describe('winter wheat stage hold', () => {
  test('names the chilling shortfall when GDD would advance a held stand', () => {
    const hold = stageHoldForStand(
      winterWheatStand(1000, 100),
      1000,
      1400,
      900,
    );
    expect(hold?.reason).toBe('vernalization_chilling_short');
    expect(hold?.requiredChillingHours).toBe(900);
    expect(hold?.chillingHours).toBe(100);
    expect(hold?.wouldBeStage).toBeDefined();
  });

  test('omits the hold once the chilling requirement is satisfied', () => {
    expect(
      stageHoldForStand(winterWheatStand(1000, 1000), 1000, 1400, 900),
    ).toBeUndefined();
  });

  test('the field observation publishes the stage hold for a winter stand', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      fields: [
        { ...field, cropStand: winterWheatStand(1000, 100) },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          stageHold?: {
            reason: string;
            wouldBeStage: string;
            requiredChillingHours: number;
            chillingHours: number;
          };
        }
      | undefined;
    expect(row?.stageHold?.reason).toBe('vernalization_chilling_short');
    expect(row?.stageHold?.chillingHours).toBe(100);
  });
});
