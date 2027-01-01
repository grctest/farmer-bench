/** Implementation regressions for the corn entity-readiness findings (F-01..F-07). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  janDayOfYearFromRunDay,
  runDayFromCalendarDate,
} from '../../../src/farmbench/core/calendar.ts';
import {
  createAgronomySystem,
  windEventGustKmh,
} from '../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  applyCropWorkOrderCompletion,
  daysBeforeMaturityForStand,
} from '../../../src/farmbench/engine/crop-completion.ts';
import { harvestQualityOverlay } from '../../../src/farmbench/engine/crop-quality.ts';
import { plantZone } from '../../../src/farmbench/engine/crop-zones.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import {
  type CropStage,
  createCropStand,
  type DailyQualityRecord,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { EventState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  calibratedPlantingYieldFactor,
  greenSnapFactor,
  plantingDateFitnessFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  canonicalVarietiesForCrop,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

type Catalog = Awaited<ReturnType<typeof loadCatalogBundle>>;
let catalog: Catalog | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function fixture(): Catalog {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function stateAt(state: FarmState, month: number, day: number): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: runDayFromCalendarDate(month, day) },
  };
}

function plantOrder(
  field: FarmState['fields'][number],
  cropId: string,
): WorkOrderState {
  return {
    id: `WO-CORN-${cropId}`,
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
      seedUnits: 33_500 * field.acres,
      seedUnit: 'seeds/ac',
      populationFactor: 1,
    },
  } as WorkOrderState;
}

function cornStand(input: {
  gddAccrued?: number;
  gddTarget?: number;
  stage?: CropStage;
  qualityHistory?: readonly DailyQualityRecord[];
}) {
  const base = createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: input.gddTarget ?? 1425,
    plantingDay: 121,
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
      harvestCostCentsPerUnit: 50,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  return {
    ...base,
    ...(input.gddAccrued === undefined ? {} : { gddAccrued: input.gddAccrued }),
    ...(input.stage === undefined ? {} : { stage: input.stage }),
    ...(input.qualityHistory === undefined
      ? {}
      : { qualityHistory: input.qualityHistory }),
  };
}

describe('F-02 corn catalog harvest window is enforced', () => {
  test('outside Sep 20-Nov 10 is blocked and inside passes', () => {
    const state = buildStartingState(fixture());
    const corn = findCropDefinition(fixture().crops, 'corn');
    if (corn === undefined) throw new Error('missing corn');
    expect(harvestWindowBlock(stateAt(state, 9, 10), 'F-001', corn)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(harvestWindowBlock(stateAt(state, 9, 25), 'F-001', corn)).toBeNull();
    expect(
      harvestWindowBlock(stateAt(state, 11, 10), 'F-001', corn),
    ).toBeNull();
    expect(harvestWindowBlock(stateAt(state, 12, 1), 'F-001', corn)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
  });

  test('corn_early uses its own Sep 5-Oct 15 window', () => {
    const state = buildStartingState(fixture());
    const early = findCropDefinition(fixture().crops, 'corn_early');
    if (early === undefined) throw new Error('missing corn_early');
    expect(harvestWindowBlock(stateAt(state, 9, 1), 'F-001', early)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(
      harvestWindowBlock(stateAt(state, 9, 20), 'F-001', early),
    ).toBeNull();
    expect(
      harvestWindowBlock(stateAt(state, 10, 20), 'F-001', early)?.code,
    ).toBe('OUTSIDE_HARVEST_WINDOW');
  });
});

describe('F-03 green snap reaches the agronomy quality fold', () => {
  test('the factor guards threshold, stage and non-corn crops', () => {
    expect(greenSnapFactor(90, true)).toBe(1);
    expect(greenSnapFactor(110, false)).toBe(1);
    expect(greenSnapFactor(110, true)).toBeLessThan(1);
    expect(greenSnapFactor(110, true)).toBeCloseTo(0.9333, 3);
  });

  test('a wind event supplies the gust that seeded weather cannot reach', () => {
    expect(windEventGustKmh([], 10)).toBe(0);
    const event: EventState = {
      id: 'EV-wind',
      eventId: 'wind',
      name: 'Damaging wind',
      day: 5,
      yearIndex: 0,
      phase: 'night',
      startTick: 4,
      expiresAtTick: 12,
      severity: 'medium',
      affectedSystems: ['agronomy'],
    };
    expect(windEventGustKmh([event], 8)).toBe(110);
    expect(windEventGustKmh([event], 99)).toBe(0);
  });

  test('a vegetative corn stand under a damaging-wind event loses physical quality', () => {
    const state = buildStartingState(fixture());
    const day = 200;
    const clock = clockAtTick((day - 1) * 4 + 3);
    const event: EventState = {
      id: 'EV-wind-corn',
      eventId: 'wind',
      name: 'Damaging wind',
      day,
      yearIndex: clock.yearIndex,
      phase: 'night',
      startTick: (day - 1) * 4,
      expiresAtTick: day * 4 + 4,
      severity: 'medium',
      affectedSystems: ['agronomy'],
    };
    const stand = { ...cornStand({ stage: 'vegetative' }), gddAccrued: 600 };
    const withStand = {
      ...state,
      clock,
      fields: state.fields.map((field, index) =>
        index === 0 ? { ...field, cropStand: stand } : field,
      ),
    };
    const run = (events: readonly EventState[]) =>
      runTick(
        { ...withStand, events },
        [createAgronomySystem(10)],
        { seed: 'corn-green-snap-test' },
        undefined,
        { allowPartialSystems: true },
      ).fields[0]?.cropStand?.qualityHistory.at(-1)?.physicalQuality ?? NaN;
    const calm = run([]);
    const storm = run([event]);
    expect(Number.isFinite(calm)).toBe(true);
    expect(storm).toBeLessThan(calm);
  }, 60000);
});

describe('F-04 corn planting curve matches the published catalog optimum', () => {
  test('the calibrated window is the Apr 25-May 20 catalog window', () => {
    expect(CALIBRATED_PLANTING_WINDOWS.corn.optimalStartDay).toBe(115);
    expect(CALIBRATED_PLANTING_WINDOWS.corn.optimalEndDay).toBe(140);
    expect(calibratedPlantingYieldFactor('corn', 105)).toBeLessThan(1);
    expect(calibratedPlantingYieldFactor('corn', 145)).toBeLessThan(1);
    expect(calibratedPlantingYieldFactor('corn', 121)).toBe(1);
  });

  test('whole-field and zoned stands share one planting-date authority', () => {
    const state = buildStartingState(fixture());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    for (const [month, day, janDay] of [
      [4, 15, 105],
      [5, 1, 121],
      [5, 25, 145],
    ] as const) {
      const clock = {
        ...state.clock,
        day: runDayFromCalendarDate(month, day),
      };
      const expected = plantingDateFitnessFactor('corn', janDay);
      const planted = applyCropWorkOrderCompletion(
        { ...state, clock },
        plantOrder(field, 'corn'),
        fixture().crops,
        clock,
        fixture().grainHandling,
      );
      const wholeFieldFitness = planted.fields[0]?.cropStand?.plantingFitness;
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
        cropId: 'corn',
        day: clock.day,
        yearIndex: state.clock.yearIndex,
        zoneAcres: field.acres,
        soilTempC: 20,
        catalogMaxYield: 220,
        referencePriceCentsPerUnit: 460,
      });
      const zoneFitness = zones[0]?.cropStand?.plantingFitness;
      expect(wholeFieldFitness).toBeCloseTo(expected, 6);
      expect(zoneFitness).toBeCloseTo(expected, 6);
      expect(zoneFitness).toBeCloseTo(wholeFieldFitness as number, 6);
    }
  });
});

describe('F-06 one variety authority for corn', () => {
  test('the guide publishes every accepted variety with matching GDD and yield', () => {
    const state = buildStartingState(fixture());
    const guideTool = findTool('get_crop_guide');
    if (guideTool === undefined) throw new Error('missing get_crop_guide');
    const result = guideTool.invoke(
      state,
      { crop: 'corn' },
      { catalog: fixture() },
    );
    const guide = (
      result.data as {
        catalog?: {
          varieties?: readonly {
            id: string;
            gddToMaturity: number;
            yieldPotentialFactor: number;
          }[];
        };
      }
    ).catalog;
    const listed = guide?.varieties ?? [];
    const canonical = canonicalVarietiesForCrop({
      cropId: 'corn',
      cropGddToMaturity: 1425,
      catalog: fixture().varieties,
    });
    expect(listed.length).toBe(canonical.length);
    for (const variety of canonical) {
      const row = listed.find((entry) => entry.id === variety.id);
      expect(row?.gddToMaturity).toBe(variety.gddToMaturity);
      expect(row?.yieldPotentialFactor).toBe(variety.yieldPotentialFactor);
    }
    expect(canonical.some((entry) => entry.id === 'corn_full_110rm')).toBe(
      true,
    );
    expect(canonical.some((entry) => entry.id === 'corn_early_95rm')).toBe(
      true,
    );
    expect(varietiesForCrop('corn').length).toBeGreaterThan(0);
  });

  test('a duplicate id with conflicting values fails validation', () => {
    const base = fixture().varieties;
    const template = base.varieties[0];
    if (template === undefined) throw new Error('empty variety catalog');
    const conflicting = {
      ...base,
      varieties: [
        ...base.varieties,
        {
          ...template,
          id: 'corn-95rm',
          crop_id: 'corn',
          maturity_offset_days: 0,
          yield_potential_pct: 50,
        },
      ],
    };
    expect(() =>
      canonicalVarietiesForCrop({
        cropId: 'corn',
        cropGddToMaturity: 1425,
        catalog: conflicting,
      }),
    ).toThrow(TypeError);
  });
});

describe('F-07 immature-grain dock for early corn harvest', () => {
  test('days before maturity dock value and a matured stand is neutral', () => {
    const state = buildStartingState(fixture());
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const mature = cornStand({
      gddAccrued: 1425,
      gddTarget: 1425,
      stage: 'mature',
    });
    const early = cornStand({
      gddAccrued: 1225,
      gddTarget: 1425,
      stage: 'mature',
      qualityHistory: [
        {
          day: 1,
          yearIndex: 0,
          tickCount: 1,
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          dailyQuality: 1,
          growthGdd: 10,
        },
      ],
    });
    expect(daysBeforeMaturityForStand(mature)).toBe(0);
    expect(daysBeforeMaturityForStand(early)).toBe(20);
    const atMaturity = harvestQualityOverlay({
      cropId: 'corn',
      stand: mature,
      field,
      daysDelayed: 0,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      harvestMoisturePct: 18,
      daysBeforeMaturity: 0,
    });
    const immature = harvestQualityOverlay({
      cropId: 'corn',
      stand: early,
      field,
      daysDelayed: 0,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      harvestMoisturePct: 18,
      daysBeforeMaturity: 20,
    });
    expect(atMaturity.valueFactor).toBe(1);
    expect(immature.valueFactor).toBeLessThan(1);
    expect(immature.valueFactor).toBeCloseTo(0.83, 6);
  });

  test('the manual day count matches the stand-derived count', () => {
    const early = cornStand({
      gddAccrued: 1225,
      gddTarget: 1425,
      stage: 'mature',
      qualityHistory: [
        {
          day: 1,
          yearIndex: 0,
          tickCount: 1,
          waterQuality: 1,
          nutrientQuality: 1,
          thermalQuality: 1,
          pestQuality: 1,
          physicalQuality: 1,
          managementQuality: 1,
          dailyQuality: 1,
          growthGdd: 10,
        },
      ],
    });
    expect(janDayOfYearFromRunDay(46)).toBe(105);
    expect(daysBeforeMaturityForStand(early)).toBe(20);
  });
});
