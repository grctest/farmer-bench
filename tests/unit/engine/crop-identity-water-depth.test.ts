/** Crop identity and water depth: varieties, phenology, irrigation, water rights and moisture. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';

import {
  advanceStoredCropQuality,
  alfalfaEstablishmentFactor,
  alfalfaForageQuality,
  alfalfaStandAgeFactor,
  harvestQualityOverlay,
  potatoBlightPressure,
  potatoBlightQuality,
  potatoCureOutcome,
  refinedRotationQualityFactor,
  sugarBeetQuality,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { phosphorusPotassiumRunoffKgHa } from '../../../src/farmbench/engine/soil.ts';
import {
  checkIrrigationFeasibility,
  irrigationEnergyCostCents,
  irrigationEnergyKwh,
} from '../../../src/farmbench/engine/water-rights.ts';
import { lodgingPercentFromWeather } from '../../../src/farmbench/engine/yield.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { waterToolEntries } from '../../../src/farmbench/tools/registry/water.ts';

// @lat: [[unit-engine#Engine unit tests#crop identity and water depth]]
describe('crop identity and water depth', () => {
  test('potato blight pressure rises with wet canopies and tight rotations', () => {
    const dry = potatoBlightPressure({
      tMinC: 15,
      tMaxC: 22,
      precipMm: 0,
      stage: 'flowering',
    });
    const wet = potatoBlightPressure({
      tMinC: 15,
      tMaxC: 22,
      precipMm: 8,
      stage: 'flowering',
    });
    const rotated = potatoBlightPressure({
      tMinC: 15,
      tMaxC: 22,
      precipMm: 8,
      stage: 'flowering',
      priorPotatoSeasons: 3,
    });
    expect(wet).toBeGreaterThan(dry);
    expect(rotated).toBeGreaterThan(wet);
    expect(potatoBlightQuality(wet)).toBeLessThan(potatoBlightQuality(dry));
  });

  test('potato curing and storability react to heat, delay and blight', () => {
    const good = potatoCureOutcome({
      soilTempC: 12,
      daysDelayed: 5,
      blightPressure: 0.1,
      cumulativeQuality: 0.9,
    });
    const poor = potatoCureOutcome({
      soilTempC: 29,
      daysDelayed: 35,
      blightPressure: 0.8,
      cumulativeQuality: 0.5,
    });
    expect(good.grade).toBe('US No. 1');
    expect(poor.grade).toBe('sample');
    expect(good.storability).toBeGreaterThan(poor.storability);
    expect(good.storageLossPctPer30Days).toBeLessThan(
      poor.storageLossPctPer30Days,
    );

    const lots = [
      {
        id: 'L-POTATO',
        productId: 'potato',
        quantity: 1_000,
        unit: 'cwt',
        valueCents: 1_000_000,
        storageQuality: {
          cropId: 'potato',
          storability: good.storability,
          storageLossPct: 0,
          storedYearIndex: 0,
          storedDay: 100,
        },
      },
    ];
    const shrunk = advanceStoredCropQuality(lots, {
      yearIndex: 0,
      day: 160,
      phase: 'night',
      ticks: 0,
    });
    expect(shrunk[0]?.quantity).toBeLessThan(1_000);
    expect(shrunk[0]?.storageQuality?.storageLossPct).toBeGreaterThan(0);
  });

  test('sugar beet sugar content and tare move grade and paid quantity', () => {
    const good = sugarBeetQuality({
      cumulativeQuality: 0.95,
      soilNitrogenKgHa: 90,
      soilWaterFraction: 0.5,
      daysDelayed: 0,
    });
    const poor = sugarBeetQuality({
      cumulativeQuality: 0.55,
      soilNitrogenKgHa: 320,
      soilWaterFraction: 0.98,
      daysDelayed: 35,
    });
    expect(good.sugarContentPct).toBeGreaterThan(poor.sugarContentPct);
    expect(good.tarePct).toBeLessThan(poor.tarePct);
    expect(good.grade).toBe('US No. 1');
    expect(poor.grade).toBe('sample');

    const field = {
      soil: {
        waterMm: 100,
        wiltingPointMm: 40,
        fieldCapacityMm: 160,
        temperatureC: 18,
        nitrogenKgHa: 90,
      },
    } as never;
    const overlay = harvestQualityOverlay({
      cropId: 'sugar_beet',
      stand: { cumulativeQuality: 0.95, plantingYear: 0 },
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: 260,
    });
    expect(overlay.quantityFactor).toBeLessThan(1);
    expect(overlay.quality?.sugarContentPct).toBeGreaterThan(0.1);
    expect(overlay.quality?.tarePct).toBeGreaterThan(0);
  });

  test('alfalfa establishes on moisture and thins as the stand ages', () => {
    const dry = alfalfaEstablishmentFactor({
      populationFactor: 1,
      soilWaterFraction: 0.05,
      plantingDay: 220,
    });
    const good = alfalfaEstablishmentFactor({
      populationFactor: 1,
      soilWaterFraction: 0.6,
      plantingDay: 220,
    });
    expect(good).toBeGreaterThan(dry);
    expect(alfalfaStandAgeFactor(1)).toBeGreaterThan(alfalfaStandAgeFactor(4));
    const young = alfalfaForageQuality({
      standAgeYears: 1,
      cumulativeQuality: 0.95,
      cuttingDelayDays: 1,
    });
    const old = alfalfaForageQuality({
      standAgeYears: 4,
      cumulativeQuality: 0.95,
      cuttingDelayDays: 12,
    });
    expect(young.qualityScore).toBeGreaterThan(old.qualityScore);
    expect(young.grade).toBe('US No. 1');
    expect(old.grade).not.toBe('US No. 1');
  });

  test('rotation, lodging and P/K runoff use the shared helpers', () => {
    const continuous = refinedRotationQualityFactor(
      [
        { cropId: 'corn', yearIndex: 0 },
        { cropId: 'corn', yearIndex: 1 },
        { cropId: 'corn', yearIndex: 2 },
      ],
      'corn',
    );
    const afterLegume = refinedRotationQualityFactor(
      [{ cropId: 'soybean', yearIndex: 2 }],
      'corn',
    );
    expect(continuous).toBeLessThan(1);
    expect(afterLegume).toBeGreaterThan(1);

    const calm = lodgingPercentFromWeather({
      windMs: 6,
      precipMm: 0,
      cropId: 'corn',
      stage: 'grain_fill',
    });
    const stormy = lodgingPercentFromWeather({
      windMs: 18,
      precipMm: 25,
      cropId: 'corn',
      stage: 'grain_fill',
      nitrogenKgHa: 300,
      nitrogenDemandKgHa: 150,
    });
    const soybean = lodgingPercentFromWeather({
      windMs: 18,
      precipMm: 25,
      cropId: 'soybean',
      stage: 'grain_fill',
    });
    expect(calm).toBe(0);
    expect(stormy).toBeGreaterThan(soybean);
    expect(soybean).toBeGreaterThan(0);

    const high = phosphorusPotassiumRunoffKgHa({
      phosphorusKgHa: 2_000,
      potassiumKgHa: 1_500,
      precipMm: 40,
      slopePct: 10,
      coverPct: 0.2,
    });
    const low = phosphorusPotassiumRunoffKgHa({
      phosphorusKgHa: 18,
      potassiumKgHa: 130,
      precipMm: 40,
      slopePct: 10,
      coverPct: 0.2,
    });
    expect(high.phosphorusKgHa).toBeGreaterThan(0);
    expect(high.potassiumKgHa).toBeGreaterThan(0);
    expect(low.phosphorusKgHa).toBe(0.125);
    expect(low.potassiumKgHa).toBe(0.832);
  });

  test('irrigation needs a right, respects well capacity, and costs energy', async () => {
    const run = await createRun({ seed: 'stream-d-water' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');

    const noRight = checkIrrigationFeasibility({
      field: { ...field, parcelId: 'hill_quarter_160' },
      mm: 25,
      acres: field.acres,
      yearIndex: 0,
      day: 1,
      parcelFeatures: [],
    });
    expect(noRight.ok).toBe(false);
    if (!noRight.ok) expect(noRight.code).toBe('NO_WATER_RIGHT');

    const implied = checkIrrigationFeasibility({
      field,
      mm: 25,
      acres: field.acres,
      yearIndex: 0,
      day: 1,
      parcelFeatures: ['home_yard'],
    });
    expect(implied.ok).toBe(true);
    if (!implied.ok) return;

    const overRight = checkIrrigationFeasibility({
      water: {
        ...implied.water,
        rights: (implied.water.rights ?? []).map((right) => ({
          ...right,
          annualLimitMl: 0.1,
          usedMl: 0,
        })),
      },
      field,
      mm: 25,
      acres: field.acres,
      yearIndex: 0,
      day: 1,
      parcelFeatures: ['home_yard'],
    });
    expect(overRight.ok).toBe(false);
    if (!overRight.ok) expect(overRight.code).toBe('WATER_RIGHT_EXCEEDED');

    const weakWell = checkIrrigationFeasibility({
      water: {
        ...implied.water,
        wells: (implied.water.wells ?? []).map((well) => ({
          ...well,
          capacityLpm: 25,
        })),
      },
      field,
      mm: 25,
      acres: field.acres,
      yearIndex: 0,
      day: 1,
      parcelFeatures: ['home_yard'],
    });
    expect(weakWell.ok).toBe(false);
    if (!weakWell.ok) expect(weakWell.code).toBe('WELL_CAPACITY_EXCEEDED');

    const deepCost = irrigationEnergyCostCents({
      mm: 50,
      acres: field.acres,
      well: implied.well,
    });
    const shallowCost = irrigationEnergyCostCents({
      mm: 25,
      acres: field.acres,
      well: implied.well,
    });
    expect(deepCost).toBeGreaterThan(shallowCost);
    expect(
      irrigationEnergyKwh({ mm: 25, acres: field.acres, well: implied.well }),
    ).toBeGreaterThan(0);

    const catalog = await loadCatalogBundle();
    const irrigateTool = fieldWorkToolEntries.find(
      (entry) => entry.tool.name === 'irrigate_field',
    )?.tool;
    if (irrigateTool === undefined) throw new Error('missing irrigate tool');
    const toolRun = await createRun({ seed: 'stream-d-water-tool' });
    const irrigate = irrigateTool.invoke(
      toolRun.state,
      { field_id: 'F-001', mm: 25 },
      { catalog },
    );
    expect(irrigate.code).toBe('OK');
    expect(irrigate.state.water?.rights?.length).toBe(1);
    const order = irrigate.data as WorkOrderState;
    const completed = applyCropWorkOrderCompletion(
      irrigate.state,
      order,
      catalog.crops,
      { ...irrigate.state.clock, phase: 'afternoon' },
    );
    const event = completed.water?.irrigationEvents?.at(-1);
    expect(event?.volumeMl).toBeGreaterThan(0);
    expect(event?.energyKwh).toBeGreaterThan(0);
    expect(accountBalanceCents(completed.ledger, 'utilities')).toBeGreaterThan(
      0,
    );
    expect(completed.finance.cashCents).toBeLessThan(
      irrigate.state.finance.cashCents,
    );
  });

  test('buying a catalog water right installs a matching well', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'stream-d-buy-water' });
    const buyTool = waterToolEntries.find(
      (entry) => entry.tool.name === 'buy_water_right',
    )?.tool;
    if (buyTool === undefined) throw new Error('missing buy_water_right');
    const bought = buyTool.invoke(
      run.state,
      { fieldId: 'F-001', sourceId: 'river_surface_right', years: 2 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    expect(bought.state.water?.rights?.[0]?.sourceType).toBe('surface');
    expect(bought.state.water?.rights?.[0]?.annualLimitMl).toBe(
      catalog.water.sources.find(
        (source) => source.id === 'river_surface_right',
      )?.annual_limit_ml,
    );
    const river = catalog.water.sources.find(
      (source) => source.id === 'river_surface_right',
    );
    expect(bought.state.water?.wells?.[0]?.capacityLpm).toBe(
      Math.round(
        (river?.max_flow_lpm ?? 0) * ((river?.reliability_pct ?? 100) / 100),
      ),
    );
    expect(bought.state.finance.cashCents).toBeLessThan(
      run.state.finance.cashCents,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(advanceStoredCropQuality).not.toBeAny();
expectTypeOf(alfalfaEstablishmentFactor).not.toBeAny();
expectTypeOf(alfalfaForageQuality).not.toBeAny();
expectTypeOf(alfalfaStandAgeFactor).not.toBeAny();
expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
expectTypeOf(checkIrrigationFeasibility).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(fieldWorkToolEntries).not.toBeAny();
expectTypeOf(harvestQualityOverlay).not.toBeAny();
expectTypeOf(irrigationEnergyCostCents).not.toBeAny();
expectTypeOf(irrigationEnergyKwh).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(lodgingPercentFromWeather).not.toBeAny();
expectTypeOf(phosphorusPotassiumRunoffKgHa).not.toBeAny();
expectTypeOf(potatoBlightPressure).not.toBeAny();
expectTypeOf(potatoBlightQuality).not.toBeAny();
expectTypeOf(potatoCureOutcome).not.toBeAny();
expectTypeOf(refinedRotationQualityFactor).not.toBeAny();
expectTypeOf(sugarBeetQuality).not.toBeAny();
expectTypeOf(waterToolEntries).not.toBeAny();
