/** Perennial crop lifecycle. */

import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { poundsPerAcreToKilogramsPerHectare } from '../../../src/farmbench/core/units.ts';
import {
  advanceFieldCrop,
  applyCropWorkOrderCompletion,
} from '../../../src/farmbench/engine/crop-completion.ts';

import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  applyNutrients,
  createSoil,
  updateSoilWithFlux,
} from '../../../src/farmbench/engine/soil.ts';

// @lat: [[unit-engine#Engine unit tests#perennial crop lifecycle]]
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
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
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
      moisturePct: null,
    });
    expect(harvested.fields[0]?.cropStand).toMatchObject({
      cropId: 'alfalfa',
      stage: 'planted',
      gddAccrued: 0,
      cumulativeQuality: 1,
    });
  });

  test('records a provisional crop-profile moisture estimate for grain harvest', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'corn-harvest-moisture', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_444,
        plantingDay: 90,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 450,
          harvestCostCentsPerUnit: 90,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1_444,
    };
    const state = {
      ...run.state,
      fields: [{ ...field, cropStand }],
    };
    const order: WorkOrderState = {
      id: 'WO-CORN-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    };

    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...state.clock, phase: 'afternoon' },
      catalog.grainHandling,
    );

    expect(harvested.inventory.at(-1)).toMatchObject({
      productId: 'corn',
      moisturePct: 24,
    });
  });

  test('estimates grain moisture from weather after physiological maturity', async () => {
    const { dailyWeather } = await import(
      '../../../src/farmbench/engine/weather.ts'
    );
    const {
      calibratedFieldDrydownRate,
      estimateFieldHarvestMoistureWithHumidityPct,
    } = await import('../../../src/farmbench/engine/harvest-moisture.ts');
    const catalog = await loadCatalogBundle();
    const seed = 'corn-post-maturity-moisture';
    const run = await createRun({ seed, catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_444,
        plantingDay: 90,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
      }),
      stage: 'mature' as const,
      gddAccrued: 1_444,
      qualityHistory: [
        {
          day: 180,
          yearIndex: 0,
          tickCount: 4,
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          dailyQuality: 1,
          growthGdd: 1_444,
        },
      ],
    };
    const state = {
      ...run.state,
      fields: [{ ...field, cropStand }],
    };
    const order: WorkOrderState = {
      id: 'WO-CORN-WEATHER-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
    };
    const weatherDays = [181, 182, 183, 184, 185].map((day) =>
      dailyWeather(seed, day),
    );
    const humiditySeries = weatherDays.map(
      (weather) => weather.relativeHumidityPct,
    );
    const drydownRatePctPerDay =
      calibratedFieldDrydownRate('corn', weatherDays, humiditySeries) ?? 0.65;
    const expectedMoisture = estimateFieldHarvestMoistureWithHumidityPct({
      maturityMoisturePct: 32.5,
      drydownRatePctPerDay,
      rewetPctPerMm: 0.4,
      baseTemperatureC: 10,
      weatherDays,
      relativeHumidityPct: humiditySeries,
    });

    const harvested = applyCropWorkOrderCompletion(
      state,
      order,
      catalog.crops,
      { ...state.clock, day: 185, phase: 'afternoon' },
      catalog.grainHandling,
      seed,
    );

    expect(harvested.inventory.at(-1)?.moisturePct).toBe(expectedMoisture);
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
        gdd: 0,
        waterQuality: 1,
      },
    );

    expect(retired).not.toHaveProperty('cropStand');
  });

  test('applies partial-area fertilizer, expenses inventory, and exposes wet-soil N loss', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'fertilizer-work-order' });
    const openingField = run.state.fields[0];
    if (openingField === undefined) throw new Error('missing starting field');
    const field = {
      ...openingField,
      soilClass: 'clay',
      soil: createSoil('clay'),
    };
    const inventoryValueCents = 5_500;
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Receive fertilizer',
      [
        {
          accountId: 'inventory',
          direction: 'debit',
          amountCents: inventoryValueCents,
        },
        {
          accountId: 'owner_equity',
          direction: 'credit',
          amountCents: inventoryValueCents,
        },
      ],
    );
    const state = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id ? field : candidate,
      ),
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-FERTILIZER-SEED',
          productId: 'fertilizer-n',
          quantity: 100,
          unit: 'lb',
          valueCents: inventoryValueCents,
        },
      ],
      ledger,
    };
    const order: WorkOrderState = {
      id: 'WO-FERTILIZER',
      operation: 'fertilize',
      fieldId: field.id,
      acres: 10,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'fertilize_soil',
        productId: 'fertilizer-n',
        rateLbPerAcre: 10,
      },
    };

    const applied = applyCropWorkOrderCompletion(state, order, catalog.crops, {
      ...state.clock,
      phase: 'afternoon',
    });

    expect(applied.fields[0]?.soil.nitrogenKgHa).toBeCloseTo(
      field.soil.nitrogenKgHa +
        poundsPerAcreToKilogramsPerHectare(10 * (10 / field.acres)),
    );
    expect(
      applied.inventory.some((lot) => lot.id === 'L-FERTILIZER-SEED'),
    ).toBe(false);
    const appliedField = applied.fields[0];
    if (appliedField === undefined) throw new Error('missing applied field');
    const wetUpdate = { precipMm: 100, et0Mm: 0, airTempC: 20 };
    const untreatedWetSoil = updateSoilWithFlux(
      { ...field.soil, waterMm: field.soil.fieldCapacityMm },
      wetUpdate,
    );
    const treatedWetSoil = updateSoilWithFlux(
      {
        ...appliedField.soil,
        waterMm: appliedField.soil.fieldCapacityMm,
      },
      wetUpdate,
    );
    expect(
      treatedWetSoil.nitrogenProcessFlux.denitrificationKgHa,
    ).toBeGreaterThan(untreatedWetSoil.nitrogenProcessFlux.denitrificationKgHa);
    expect(treatedWetSoil.nitrogenProcessFlux.leachingKgHa).toBeGreaterThan(
      untreatedWetSoil.nitrogenProcessFlux.leachingKgHa,
    );
    const fertilizerPosting = applied.ledger.postings.at(-1);
    expect(fertilizerPosting?.entries).toEqual([
      {
        accountId: 'fertilizer',
        direction: 'debit',
        amountCents: inventoryValueCents,
      },
      {
        accountId: 'inventory',
        direction: 'credit',
        amountCents: inventoryValueCents,
      },
    ]);
    assertLedgerBalanced(applied.ledger);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceFieldCrop).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(applyNutrientFlux).not.toBeAny();
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(poundsPerAcreToKilogramsPerHectare).not.toBeAny();
expectTypeOf(updateSoilWithFlux).not.toBeAny();
