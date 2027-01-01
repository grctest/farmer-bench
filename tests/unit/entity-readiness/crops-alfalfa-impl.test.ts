/** Regression tests for the alfalfa entity-readiness implementation (F-01..F-15). */
import { describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  calendarDateFromRunDay,
  janDayOfYearFromRunDay,
} from '../../../src/farmbench/core/calendar.ts';
import { perCutGddTargetForCrop } from '../../../src/farmbench/engine/crop-completion.ts';
import { alfalfaPreCutRainDamagePct } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  alfalfaEstablishmentFactor,
  grainMoistureBandsForCrop,
  harvestGradeForCrop,
  refinedRotationQualityFactor,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  applyZoneDECommit,
  settleZonedHarvest,
} from '../../../src/farmbench/engine/crop-zone-commit.ts';
import type { ZoneWithCrop } from '../../../src/farmbench/engine/crop-zones.ts';
import { forageCutBlockReason } from '../../../src/farmbench/engine/forage.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import { harvestExplainView } from '../../../src/farmbench/engine/observe-views.ts';
import {
  createCropStand,
  forageDormancyWindow,
  gddForDay,
  stageForStandGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  isStoneSensitiveCrop,
  stoneBruiseRiskPct,
  stoneCeilingByCrop,
} from '../../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  hasReplantTriggerForCrop,
  REPLANT_TRIGGERS,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { lotSettlementGuard } from '../../../src/farmbench/tools/settlement-guard.ts';

const catalog = await loadCatalogBundle();

function alfalfaCrop() {
  const crop = findCropDefinition(catalog.crops, 'alfalfa');
  if (crop === undefined) throw new Error('alfalfa catalog row missing');
  return crop;
}

function alfalfaStand() {
  return createCropStand({
    cropId: 'alfalfa',
    baseTempC: 5,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay: 172,
    plantingYear: 0,
    vernalizationIncluded: false,
    vernalizationHours: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 1.5,
    yieldUnit: 't',
  });
}

function stateWithAlfalfaStand(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting field missing');
  return {
    ...base,
    fields: [
      {
        ...field,
        cropStand: {
          ...alfalfaStand(),
          stage: 'mature',
          gddAccrued: 1000,
          cumulativeQuality: 0.96,
          biologicalYieldPerAcre: 1.5,
        },
      },
      ...base.fields.slice(1),
    ],
  };
}

describe('F-01 harvest calendar months gate', () => {
  test('inside a catalog month is allowed, outside is refused', () => {
    const base = stateWithAlfalfaStand();
    const crop = alfalfaCrop();
    const fieldId = base.fields[0]!.id;
    const inMonth = {
      ...base,
      clock: { ...base.clock, day: 93 }, // June 1
    };
    expect(harvestWindowBlock(inMonth, fieldId, crop, 0)).toBeNull();
    const outMonth = {
      ...base,
      clock: { ...base.clock, day: 123 }, // July 1
    };
    const block = harvestWindowBlock(outMonth, fieldId, crop, 0);
    expect(block?.code).toBe('OUTSIDE_HARVEST_WINDOW');
    expect(block?.data.month).toBe(7);
  });
});

describe('F-02 four-cut calendar', () => {
  test('per-cut target divides the catalog GDD across the published cut months', () => {
    expect(perCutGddTargetForCrop(alfalfaCrop())).toBe(250);
  });

  test('the effective per-cut target lets a season reach four mature cuts in months 5/6/8/9', () => {
    const target = perCutGddTargetForCrop(alfalfaCrop());
    const allowed = new Set([5, 6, 8, 9]);
    let accrued = 0;
    const cuts: number[] = [];
    for (let day = 1; day <= 365; day += 1) {
      const weather = dailyWeather('seed-1', day);
      accrued += gddForDay(5, weather.tMinC, weather.tMaxC, 30);
      const month = calendarDateFromRunDay(day).month;
      if (accrued >= target && allowed.has(month) && !cuts.includes(month)) {
        cuts.push(month);
        accrued = 0;
      }
    }
    expect(cuts).toEqual([5, 6, 8, 9]);
  });

  test('forage seam allows four cuts per crop year then refuses', () => {
    const base = stateWithAlfalfaStand();
    const field = base.fields[0]!;
    const clock = { ...base.clock, day: 120, yearIndex: 0 };
    const withForage = (count: number): FarmState => ({
      ...base,
      clock,
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: Array.from({ length: count }, (_, index) => ({
            fieldId: field.id,
            cropId: 'alfalfa' as const,
            cutYearIndex: 0,
            cutDay: 90 + index * 20,
            cutAcres: field.acres,
            cutYieldKgHa: 1000,
            moisturePct: 15,
            qualityPct: 90,
            rainHits: 0,
            status: 'baled' as const,
          })),
          lots: [],
          tests: [],
        },
      },
    });
    expect(
      forageCutBlockReason(
        withForage(0),
        field.id,
        'alfalfa',
        field.acres,
        clock,
      ),
    ).toBeNull();
    expect(
      forageCutBlockReason(
        withForage(3),
        field.id,
        'alfalfa',
        field.acres,
        clock,
      ),
    ).toBeNull();
    expect(
      forageCutBlockReason(
        withForage(4),
        field.id,
        'alfalfa',
        field.acres,
        clock,
      ),
    ).toBe('NO_FORAGE_STAND');
  });
});

describe('F-03 zoned harvest rain damage', () => {
  test('a rained-on zone grades down and pays less than a dry zone', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0]!;
    const crop = alfalfaCrop();
    const stand = {
      ...alfalfaStand(),
      stage: 'mature' as const,
      gddAccrued: 1000,
      cumulativeQuality: 0.96,
      biologicalYieldPerAcre: 1.5,
      valuation: {
        kind: 'perennial' as const,
        referencePriceCentsPerUnit: 15_000,
        harvestCostCentsPerUnit: 500,
        expectedCutsPerYear: 4,
        standLifeYears: 6,
        establishmentCostCentsPerAcre: 30_000,
      },
    };
    const zone: ZoneWithCrop = {
      id: 'Z-01',
      acres: field.acres,
      standStatus: 'active',
      cropStand: stand,
    };
    const run = (day: number) => {
      const state: FarmState = {
        ...base,
        clock: { ...base.clock, day },
        fields: [
          {
            ...field,
            zones: [zone],
            zoneSoils: { 'Z-01': field.soil },
            zoneHistories: {},
            fieldHistory: [],
          },
        ],
      };
      const order = {
        id: 'WO-RAIN',
        operation: 'harvest',
        fieldId: field.id,
        acres: zone.acres,
        zones: [{ id: zone.id, acres: zone.acres }],
        effectData: { kind: 'harvest_crop', cropId: 'alfalfa' },
        status: 'complete',
      } as unknown as WorkOrderState;
      return settleZonedHarvest({
        state,
        order,
        field: state.fields[0]!,
        zone,
        stand,
        crop,
        acres: zone.acres,
        referencePriceCentsPerUnit: 15_000,
        clock: state.clock,
        seed: 'seed-1',
      });
    };
    const dry = run(122);
    const wet = run(184);
    expect(alfalfaPreCutRainDamagePct('seed-1', 184)).toBe(1);
    expect(dry.gradeCeiling).toBe('US No. 1');
    expect(wet.gradeCeiling).not.toBe('US No. 1');
    expect(wet.storageQuality?.storability ?? 1).toBeLessThan(
      dry.storageQuality?.storability ?? 1,
    );
  });
});

describe('F-04 wet baling hard gate on graded lots', () => {
  test('settlement guard refuses a graded alfalfa lot at 24% moisture', () => {
    const base = buildStartingState(catalog);
    const lot = {
      id: 'L-ALF-WET',
      productId: 'alfalfa',
      quantity: 10,
      unit: 't',
      valueCents: 150_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'alfalfa',
        handlingClass: 'forage' as const,
        storability: 0.5,
        storageLossPct: 0,
        moisturePct: 24,
        storedYearIndex: 0,
        storedDay: 1,
      },
    };
    const block = lotSettlementGuard({
      state: { ...base, inventory: [...base.inventory, lot] },
      lots: [lot],
    });
    expect(block?.code).toBe('WET_BALING_COMBUSTION_RISK');
    const dryLot = {
      ...lot,
      storageQuality: {
        ...lot.storageQuality,
        moisturePct: 16,
        storability: 0.9,
      },
    };
    expect(
      lotSettlementGuard({
        state: { ...base, inventory: [...base.inventory, dryLot] },
        lots: [dryLot],
      }),
    ).toBeNull();
  });
});

describe('F-05 hay moisture grade band', () => {
  test('a 16% moisture hay lot is not graded high moisture', () => {
    expect(grainMoistureBandsForCrop('alfalfa').gradeCeilingPct).toBe(18);
    expect(
      harvestGradeForCrop({
        cropId: 'alfalfa',
        moisturePct: 16,
        testWeightLbPerBu: 60,
        gradeCeilingPct: grainMoistureBandsForCrop('alfalfa').gradeCeilingPct,
        minTestWeightLbPerBu: 54,
      }),
    ).not.toBe('high moisture');
    expect(
      harvestGradeForCrop({
        cropId: 'alfalfa',
        moisturePct: 25,
        testWeightLbPerBu: 60,
        gradeCeilingPct: grainMoistureBandsForCrop('alfalfa').gradeCeilingPct,
        minTestWeightLbPerBu: 54,
      }),
    ).toBe('high moisture');
  });
});

describe('F-06 establishment late factor uses Jan day', () => {
  test('Sep 10 planting is not late, October is penalised', () => {
    const sep06 = alfalfaEstablishmentFactor({
      populationFactor: 1,
      soilWaterFraction: 0.5,
      plantingDay: janDayOfYearFromRunDay(190),
    });
    const oct = alfalfaEstablishmentFactor({
      populationFactor: 1,
      soilWaterFraction: 0.5,
      plantingDay: janDayOfYearFromRunDay(240),
    });
    expect(sep06).toBe(1);
    expect(oct).toBeLessThan(1);
  });
});

describe('F-07 zoned planting applies establishment factor', () => {
  test('a dry zoned seedbed lowers the zoned stand yield potential', () => {
    const build = (waterMm: number) => {
      const base = buildStartingState(catalog);
      const field = base.fields[0]!;
      const zone: ZoneWithCrop = {
        id: 'Z-01',
        acres: field.acres,
        standStatus: 'fallow',
      };
      return {
        ...base,
        clock: { ...base.clock, day: 172 },
        fields: [
          {
            ...field,
            zones: [zone],
            zoneSoils: {
              'Z-01': {
                ...field.soil,
                fieldCapacityMm: 100,
                wiltingPointMm: 40,
                waterMm,
              },
            },
            zoneHistories: {},
          },
        ],
      };
    };
    const order = {
      id: 'WO-ZONED-PLANT',
      operation: 'plant',
      fieldId: 'F-001',
      acres: 40,
      zones: [{ id: 'Z-01', acres: 40 }],
      effectData: {
        kind: 'plant_crop',
        cropId: 'alfalfa',
        populationFactor: 1,
      },
      status: 'complete',
    } as unknown as WorkOrderState;
    const wet = applyZoneDECommit(
      build(90),
      order,
      'Z-01',
      { ...buildStartingState(catalog).clock, day: 172 },
      catalog.crops,
    );
    const dry = applyZoneDECommit(
      build(42),
      order,
      'Z-01',
      { ...buildStartingState(catalog).clock, day: 172 },
      catalog.crops,
    );
    const wetZone = wet.fields[0]?.zones?.[0] as ZoneWithCrop | undefined;
    const dryZone = dry.fields[0]?.zones?.[0] as ZoneWithCrop | undefined;
    expect(wetZone?.cropStand?.yieldPotentialPerAcre ?? 0).toBeGreaterThan(
      dryZone?.cropStand?.yieldPotentialPerAcre ?? 0,
    );
  });
});

describe('F-08 whole-field soil temperature gate', () => {
  test('a 4 C seedbed refuses alfalfa planting, 6 C passes the gate', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0]!;
    const tempState = (temperatureC: number): FarmState => ({
      ...base,
      clock: { ...base.clock, day: 172 },
      fields: [
        { ...field, soil: { ...field.soil, temperatureC } },
        ...base.fields.slice(1),
      ],
    });
    const tooCold = findTool('plant_field')?.invoke(
      tempState(4),
      { fieldId: field.id, cropId: 'alfalfa' },
      { catalog },
    );
    expect(tooCold?.code).toBe('SOIL_TEMP_GATE');
    const warm = findTool('plant_field')?.invoke(
      tempState(6),
      { fieldId: field.id, cropId: 'alfalfa' },
      { catalog },
    );
    expect(warm?.code).not.toBe('SOIL_TEMP_GATE');
  });
});

describe('F-09 alfalfa replant trigger', () => {
  test('a published trigger exists', () => {
    expect(hasReplantTriggerForCrop('alfalfa')).toBe(true);
    expect(REPLANT_TRIGGERS.alfalfa.targetPlantsPerAcre).toBe(1_750_000);
  });
});

describe('F-10 stand life reaches the floor', () => {
  test('the catalog stand life lets year six hit the 0.65 floor', () => {
    expect(alfalfaCrop().stand_life_years).toBe(6);
  });
});

describe('F-11 unified sale loop', () => {
  test('sell_forage prices a graded alfalfa lot by grade', () => {
    const base = buildStartingState(catalog);
    const lot = (grade: string) => ({
      id: 'L-ALF-SELL',
      productId: 'alfalfa',
      quantity: 10,
      unit: 't',
      valueCents: 150_000,
      grade,
      storageQuality: {
        cropId: 'alfalfa',
        handlingClass: 'forage' as const,
        storability: 0.9,
        storageLossPct: 0,
        moisturePct: 15,
        storedYearIndex: 0,
        storedDay: 1,
      },
    });
    const gradePrice = (grade: string) => {
      const state = { ...base, inventory: [lot(grade)] };
      const sold = findTool('sell_forage')?.invoke(
        state,
        { product: 'alfalfa', quantityKg: 1000, lotId: 'L-ALF-SELL' },
        { catalog },
      );
      expect(sold?.code).toBe('OK');
      if (sold === undefined) throw new Error('sell_forage missing');
      return (sold.data as { priceCentsPerUnit: number }).priceCentsPerUnit;
    };
    expect(gradePrice('sample')).toBeLessThan(gradePrice('US No. 1'));
  });
});

describe('F-12 forage stage and persisted dormancy', () => {
  test('stageForStandGdd returns the forage ladder for an alfalfa cut', () => {
    const stand = alfalfaStand();
    expect(stageForStandGdd(stand, 600, 1000, 600, {})).toBe('bud');
    expect(stageForStandGdd(stand, 800, 1000, 600, {})).toBe('bloom');
    expect(stageForStandGdd(stand, 100, 1000, 600, { dormant: true })).toBe(
      'dormancy',
    );
    expect(forageDormancyWindow(330)).toBe(true);
    expect(forageDormancyWindow(1)).toBe(true);
    expect(forageDormancyWindow(200)).toBe(false);
    expect(stageForStandGdd(stand, 600, 1000)).toBe('flowering');
  });
});

describe('F-13 legume rotation credit', () => {
  test('alfalfa after alfalfa does not earn the +2% legume credit', () => {
    const after = refinedRotationQualityFactor(
      [{ cropId: 'alfalfa', yearIndex: 0, yieldPerAcre: 6 }],
      'corn',
    );
    const self = refinedRotationQualityFactor(
      [{ cropId: 'alfalfa', yearIndex: 0, yieldPerAcre: 6 }],
      'alfalfa',
    );
    expect(after).toBeGreaterThan(1);
    expect(self).toBeLessThan(1);
  });
});

describe('F-14 advertised helpers are wired', () => {
  test('weather forecast publishes a weatherYear season summary', () => {
    const base = buildStartingState(catalog);
    const result = findTool('get_weather_forecast')?.invoke(
      base,
      { days: 1 },
      { catalog, seed: 'seed-1' },
    );
    expect(result?.code).toBe('OK');
    if (result === undefined) throw new Error('forecast tool missing');
    const summary = (
      result.data as {
        seasonSummary?: { gddBase5C: number };
      }
    ).seasonSummary;
    expect(summary?.gddBase5C ?? 0).toBeGreaterThan(0);
  });

  test('field explain publishes a projected next-day stage', () => {
    const state = stateWithAlfalfaStand();
    const explain = harvestExplainView(state.fields[0]!, state, 'seed-1');
    expect(explain?.nextDayProjection?.stage.length ?? 0).toBeGreaterThan(0);
  });
});

describe('F-15 stony ground prices alfalfa', () => {
  test('alfalfa is stone-sensitive with a published ceiling', () => {
    expect(isStoneSensitiveCrop('alfalfa')).toBe(true);
    expect(stoneBruiseRiskPct(2, 'alfalfa')).toBeGreaterThan(0);
    expect(stoneCeilingByCrop('alfalfa')).toBe(1);
  });
});
