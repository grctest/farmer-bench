/** Implementation regressions for the soybean entity-readiness findings (SB-01..SB-10). */
import { describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { seedPopulationForCrop } from '../../../src/farmbench/catalog/seed-populations.ts';
import {
  runDayFromCalendarDate,
  runDayFromJanDayOfYear,
} from '../../../src/farmbench/core/calendar.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { harvestShatterFactor } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { plantZone } from '../../../src/farmbench/engine/crop-zones.ts';
import { sproutDamagePctForHarvest } from '../../../src/farmbench/engine/harvest.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { soilClassYieldMultiplier } from '../../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingYieldFactor,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  plantingDateFitnessFactor,
  REPLANT_TRIGGERS,
  standingShatterPct,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { canonicalVarietiesForCrop } from '../../../src/farmbench/engine/varieties.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function soyCrop() {
  const crop = findCropDefinition(catalog.crops, 'soybean');
  if (crop === undefined) throw new Error('soybean catalog row missing');
  return crop;
}

function stateAt(state: FarmState, month: number, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day: runDayFromCalendarDate(month, day),
    },
  };
}

function plantOrder(
  field: FarmState['fields'][number],
  cropId: string,
): WorkOrderState {
  return {
    id: `WO-SOY-${cropId}`,
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'plant_crop',
      cropId,
      seedUnits: 140_000 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    },
  } as WorkOrderState;
}

function zonedSoybeanStand(janDay: number) {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  // biome-ignore lint/suspicious/noExplicitAny: minimal zone fixture
  let zones: any = [
    {
      id: 'Z-01',
      acres: field.acres,
      yieldPotentialPct: 100,
      soilClass: 'B',
    },
  ];
  zones = plantZone(zones, {
    fieldId: field.id,
    zoneId: 'Z-01',
    cropId: 'soybean',
    day: runDayFromJanDayOfYear(janDay),
    yearIndex: state.clock.yearIndex,
    zoneAcres: field.acres,
    soilTempC: 20,
    catalogMaxYield: 70,
    referencePriceCentsPerUnit: 1150,
  });
  return { state, field, stand: zones[0]?.cropStand };
}

describe('SB-01 zoned planting shares the calibrated calendar and coverage void', () => {
  test('the zoned date fitness matches the whole-field authority', () => {
    const { state, field } = zonedSoybeanStand(150);
    const clock = {
      ...state.clock,
      day: runDayFromJanDayOfYear(150),
    };
    const whole = applyCropWorkOrderCompletion(
      { ...state, clock },
      plantOrder(field, 'soybean'),
      catalog.crops,
      clock,
      catalog.grainHandling,
    );
    const wholeFitness = whole.fields[0]?.cropStand?.plantingFitness;
    expect(wholeFitness).toBeCloseTo(
      plantingDateFitnessFactor('soybean', 150),
      6,
    );
    const { stand } = zonedSoybeanStand(150);
    expect(stand?.plantingFitness).toBeCloseTo(wholeFitness as number, 6);
  });

  test('past the day-166 final planting date the zoned stand takes the 0.7 void', () => {
    const { stand } = zonedSoybeanStand(182);
    const expectedFitness =
      calibratedPlantingYieldFactor('soybean', 182) *
      FINAL_PLANTING_VOID_FACTOR;
    expect(finalPlantingCoverage('soybean', 182)).toBe('void_uninsured');
    expect(stand?.yieldPotentialPerAcre).toBeCloseTo(
      70 * soilClassYieldMultiplier('B') * expectedFitness,
      3,
    );
    // An in-window optimum planting keeps the unvoided potential.
    const optimum = zonedSoybeanStand(150).stand;
    expect(optimum?.yieldPotentialPerAcre).toBeCloseTo(
      70 * soilClassYieldMultiplier('B'),
      3,
    );
  });
});

describe('SB-02 the soybean harvest window is enforced', () => {
  test('Sep 10 and Dec 1 are blocked while Oct 20 passes', () => {
    const state = buildStartingState(catalog);
    const crop = soyCrop();
    expect(harvestWindowBlock(stateAt(state, 9, 10), 'F-001', crop)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(
      harvestWindowBlock(stateAt(state, 10, 20), 'F-001', crop),
    ).toBeNull();
    expect(harvestWindowBlock(stateAt(state, 12, 1), 'F-001', crop)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
  });
});

describe('SB-03 standing soybean shatter reaches the harvest settlement', () => {
  test('a 30-day delayed stand loses its persisted shatter share', () => {
    expect(standingShatterPct(30)).toBeCloseTo(12, 6);
    expect(
      harvestShatterFactor({
        cropId: 'soybean',
        harvestMoisturePct: 13,
        daysDelayed: 0,
        biologicalYieldPerAcre: 60,
        isProduceHarvest: false,
        standingShatterPct: 0,
      }),
    ).toBe(1);
    const delayed = harvestShatterFactor({
      cropId: 'soybean',
      harvestMoisturePct: 13,
      daysDelayed: 30,
      biologicalYieldPerAcre: 60,
      isProduceHarvest: false,
    });
    expect(delayed).toBeCloseTo(1 - 12 / 100, 6);
    const persisted = harvestShatterFactor({
      cropId: 'soybean',
      harvestMoisturePct: 13,
      daysDelayed: 0,
      biologicalYieldPerAcre: 60,
      isProduceHarvest: false,
      standingShatterPct: standingShatterPct(30),
    });
    expect(persisted).toBeCloseTo(delayed, 6);
  });

  test('the moisture shatter curve still prices a dry lot on top', () => {
    const dry = harvestShatterFactor({
      cropId: 'soybean',
      harvestMoisturePct: 9,
      daysDelayed: 0,
      biologicalYieldPerAcre: 60,
      isProduceHarvest: false,
    });
    expect(dry).toBeLessThan(1);
    expect(dry).toBeGreaterThan(0.95);
  });
});

describe('SB-04 soybean wet-harvest sprout damage', () => {
  test('a 20% moisture lot after 10 wet days sprouts; a 12% lot stays clean', () => {
    expect(
      sproutDamagePctForHarvest({
        moisturePct: 20,
        daysDelayed: 10,
        rainMm: 0,
      }),
    ).toBeGreaterThan(0);
    expect(
      sproutDamagePctForHarvest({
        moisturePct: 12,
        daysDelayed: 0,
        rainMm: 0,
      }),
    ).toBe(0);
  });

  test('a delayed soybean harvest persists sprout damage and the sample grade', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = {
      ...createCropStand({
        cropId: 'soybean',
        baseTempC: 10,
        upperTempC: 30,
        gddTarget: 1200,
        plantingDay: 140,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 70,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 1150,
          harvestCostCentsPerUnit: 100,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      cumulativeQuality: 0.9,
      biologicalYieldPerAcre: 60,
      qualityHistory: [
        {
          day: 200,
          yearIndex: 0,
          tickCount: 4,
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          dailyQuality: 1,
          growthGdd: 1200,
        },
      ],
    };
    const state210: FarmState = {
      ...state,
      clock: { ...state.clock, day: 210 },
      fields: [{ ...field, cropStand: stand }],
    };
    const order: WorkOrderState = {
      id: 'WO-SOY-SPROUT',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'soybean' },
    };
    const after = applyCropWorkOrderCompletion(
      state210,
      order,
      catalog.crops,
      state210.clock,
      catalog.grainHandling,
    );
    const lot = after.inventory.at(-1) as
      | { sproutDamagePct?: number; grade?: string }
      | undefined;
    expect(lot?.sproutDamagePct ?? 0).toBeGreaterThan(0);
    expect(lot?.grade).toBe('sprout_damaged');
  });
});

describe('SB-07 the ET rainfed-vs-irrigated counterfactual is published', () => {
  test('get_field_status surfaces the counterfactual for a soybean stand', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = {
      ...createCropStand({
        cropId: 'soybean',
        baseTempC: 10,
        upperTempC: 30,
        gddTarget: 1200,
        plantingDay: 100,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 60,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 1150,
          harvestCostCentsPerUnit: 100,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'flowering' as const,
      etDeficitFactor: 0.8,
    };
    const withStand: FarmState = {
      ...state,
      fields: [{ ...field, cropStand: stand }],
    };
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const result = tool.invoke(withStand, {}, { catalog, seed: 'soy-cf' });
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['etWaterQualityCounterfactual']).toBeDefined();
    const cf = row?.['etWaterQualityCounterfactual'] as {
      rainfedFactor: number;
      irrigatedFactor: number;
      ky: number;
    };
    expect(cf.rainfedFactor).toBeLessThanOrEqual(1);
    expect(cf.ky).toBeGreaterThan(0);
  });
});

describe('SB-09 the soybean replant target matches the catalog final stand', () => {
  test('REPLANT_TRIGGERS.soybean.targetPlantsPerAcre equals the final stand', () => {
    const finalStand = seedPopulationForCrop(soyCrop()).finalStandSeedsPerAcre;
    expect(finalStand).toBe(122_500);
    expect(REPLANT_TRIGGERS.soybean.targetPlantsPerAcre).toBe(122_500);
  });
});

describe('SB-10 one soybean variety authority', () => {
  test('the guide lists every accepted variety with matching GDD and yield', () => {
    const state = buildStartingState(catalog);
    const guideTool = findTool('get_crop_guide');
    if (guideTool === undefined) throw new Error('missing get_crop_guide');
    const result = guideTool.invoke(state, { crop: 'soybean' }, { catalog });
    const listed =
      (
        result.data as {
          catalog?: {
            varieties?: readonly {
              id: string;
              gddToMaturity: number;
              yieldPotentialFactor: number;
            }[];
          };
        }
      ).catalog?.varieties ?? [];
    const canonical = canonicalVarietiesForCrop({
      cropId: 'soybean',
      cropGddToMaturity: soyCrop().gdd.to_maturity_c_days,
      catalog: catalog.varieties,
    });
    expect(listed.length).toBe(canonical.length);
    for (const variety of canonical) {
      const row = listed.find((entry) => entry.id === variety.id);
      expect(row?.gddToMaturity).toBe(variety.gddToMaturity);
      expect(row?.yieldPotentialFactor).toBe(variety.yieldPotentialFactor);
    }
    expect(canonical.map((variety) => variety.id)).toEqual(
      expect.arrayContaining(['soybean_early_group_1']),
    );
  });

  test('a duplicate soybean id with conflicting values fails validation', () => {
    const base = catalog.varieties;
    const conflicting = {
      ...base,
      varieties: [
        ...base.varieties,
        {
          ...base.varieties[0]!,
          id: 'soybean-2.8mg',
          crop_id: 'soybean',
          maturity_offset_days: 10,
          yield_potential_pct: 50,
        },
      ],
    };
    expect(() =>
      canonicalVarietiesForCrop({
        cropId: 'soybean',
        cropGddToMaturity: soyCrop().gdd.to_maturity_c_days,
        catalog: conflicting,
      }),
    ).toThrow(TypeError);
  });
});
