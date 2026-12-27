/** Round-69 agent-2 sweep: distinct spray modes on the resistance payload. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

function spray(id: string, fieldId: string, mode: string, tick: number) {
  return {
    id,
    operation: 'spray',
    fieldId,
    acres: 80,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    lastProgressTick: tick,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      modeOfAction: mode,
    },
  };
}

describe('distinct spray modes', () => {
  test('counts distinct modes applied to the field', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      workOrders: [
        ...base.workOrders,
        spray('WO-S1', field.id, 'herbicide_a', 10),
        spray('WO-S2', field.id, 'herbicide_b', 20),
        spray('WO-S3', field.id, 'herbicide_a', 30),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | { sprayResistance?: { distinctModes?: number } }
      | undefined;
    expect(row?.sprayResistance?.distinctModes).toBe(2);
  });
});

describe('field heat quality', () => {
  test('publishes the latest thermal quality factor and the crop risk chip', async () => {
    const { createCropStand } = await import(
      '../../src/farmbench/engine/phenology.ts'
    );
    const { fieldRisk } = await import('../../src/_astro/src/game/crop-plan.ts');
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
      qualityHistory: [{ thermalQuality: 0.7 }],
    };
    const state = {
      ...base,
      fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | { heatQualityPct?: number }
      | undefined;
    expect(row?.heatQualityPct).toBe(70);
    const chip = fieldRisk(row).find((entry) => entry.id === 'heat-quality');
    expect(chip?.value).toBe('70%');
    expect(chip?.tone).toBe('danger');
  });
});
