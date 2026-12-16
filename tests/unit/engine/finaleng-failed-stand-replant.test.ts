/** Final engine acceptance: a failed stand must be explicitly replanted in place. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
const catalog = await loadCatalogBundle();

describe('finaleng failed-stand replant', () => {
  test('a failed stand needs an explicit replant order and accepts one', async () => {
    const run = await createRun({ seed: 'finaleng-replant' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const failedStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1425,
        plantingDay: 50,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 460,
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'failed' as const,
    };
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 60, phase: 'morning' as const },
      fields: [{ ...field, cropStand: failedStand }],
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SEED-FINALENG',
          productId: 'seed-corn',
          unit: 'seeds',
          quantity: 33500 * field.acres,
          valueCents: 1_000_000,
        },
      ],
    };
    const seedUnits = 33500 * field.acres;

    const denied = createPlantingWorkOrder(
      state,
      { field_id: field.id, crop: 'corn', seed_units: seedUnits },
      { catalog, seed: run.seed },
    );
    expect(denied.code).toBe('REPLANT_REQUIRED');
    expect(
      (denied.data as { replant: { feasible: boolean } }).replant.feasible,
    ).toBe(true);

    const accepted = createPlantingWorkOrder(
      state,
      {
        field_id: field.id,
        crop: 'corn',
        seed_units: seedUnits,
        replant: true,
        planterDepthIn: 2,
        targetPopulationPerAcre: 33500,
      },
      { catalog, seed: run.seed },
    );
    expect(['OK', 'QUEUED']).toContain(accepted.code);
    const order = accepted.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('plant_crop');
    if (order?.effectData?.kind === 'plant_crop') {
      expect(order.effectData.replant).toBe(true);
    }
  });
});
