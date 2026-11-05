import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceFieldCrop,
  applyCropWorkOrderCompletion,
} from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  applyNutrients,
} from '../../../src/farmbench/engine/soil.ts';

describe('perennial crop lifecycle', () => {
  test('keeps an alfalfa stand after a cut and records only that cut in inventory', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'alfalfa-cut-lifecycle', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const soilUptakeKgHa = {
      nitrogenKgHa: 60,
      phosphorusKgHa: 15,
      potassiumKgHa: 70,
    };
    const soilAfterUptake = applyNutrientFlux(
      applyNutrients(field.soil, {
        nitrogenKgHa: 100,
        phosphorusKgHa: 100,
        potassiumKgHa: 100,
      }),
      { applied: {}, cropUptake: soilUptakeKgHa, losses: {} },
    );
    const cropStand = {
      ...createCropStand({
        cropId: 'alfalfa',
        baseTempC: 5,
        gddTarget: 1_000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 1.5,
        yieldUnit: 't',
        valuation: {
          kind: 'perennial' as const,
          referencePriceCentsPerUnit: 20_000,
          harvestCostCentsPerUnit: 4_000,
          expectedCutsPerYear: 4,
          standLifeYears: 4,
          establishmentCostCentsPerAcre: 60_000,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1_000,
      cumulativeQuality: 0.8,
      biologicalYieldPerAcre: 1.2,
      soilNutrientUptakeKgHa: soilUptakeKgHa,
    };
    const state = {
      ...run.state,
      fields: [{ ...field, soil: soilAfterUptake, cropStand }],
    };
    const order: WorkOrderState = {
      id: 'WO-ALFALFA-CUT',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      effectData: { kind: 'harvest_crop', cropId: 'alfalfa' },
    };

    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...state.clock, phase: 'afternoon' },
    );

    expect(harvested.inventory.at(-1)).toMatchObject({
      productId: 'alfalfa',
      quantity: 48,
      unit: 't',
    });
    expect(harvested.fields[0]?.cropStand).toMatchObject({
      cropId: 'alfalfa',
      stage: 'planted',
      gddAccrued: 0,
      cumulativeQuality: 1,
    });
  });

  test('retires a perennial stand after its four-year life', async () => {
    const run = await createRun({ seed: 'alfalfa-stand-expiration' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = createCropStand({
      cropId: 'alfalfa',
      baseTempC: 5,
      gddTarget: 1_000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 1.5,
      yieldUnit: 't',
      valuation: {
        kind: 'perennial',
        referencePriceCentsPerUnit: 20_000,
        harvestCostCentsPerUnit: 4_000,
        expectedCutsPerYear: 4,
        standLifeYears: 4,
        establishmentCostCentsPerAcre: 60_000,
      },
    });

    const retired = advanceFieldCrop(
      { ...field, cropStand },
      {
        day: 365,
        yearIndex: 3,
        phase: 'night',
        airTempC: 20,
        waterQuality: 1,
      },
    );

    expect(retired).not.toHaveProperty('cropStand');
  });
});
