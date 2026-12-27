/** Round-127 agent-2 sweep: crust incident identity on the field observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('field crust incident projection', () => {
  test('publishes the event day, count, loss and 48h rain', () => {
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
      crustLossPct: 12,
      crustRain48hMm: 25,
      crustLastLossDay: 8,
      crustLossCount: 2,
    };
    const state = {
      ...base,
      fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
    };
    const observation = buildObservation(state as never, {});
    const incident = (
      observation.fields[0] as
        | {
            crustIncident?: {
              lastLossDay?: number;
              lossCount?: number;
              lossPct?: number;
              rain48hMm?: number;
            };
          }
        | undefined
    )?.crustIncident;
    expect(incident?.lastLossDay).toBe(8);
    expect(incident?.lossCount).toBe(2);
    expect(incident?.lossPct).toBe(12);
    expect(incident?.rain48hMm).toBe(25);
  });

  test('omits the incident when no crust loss is recorded', () => {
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
    const incident = (
      observation.fields[0] as { crustIncident?: unknown } | undefined
    )?.crustIncident;
    expect(incident).toBeUndefined();
  });
});
