/**
 * WP-C01 zoned/whole-field parity: the zoned harvest settlement must apply the
 * same pollination, bee-hazard, sclerotinia and shatter adjustments the
 * whole-field harvest prices, from the same shared helpers.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { soybeanShatterBushelsPerAcre } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  applyHarvestCompletion,
  harvestPollinationValueFactor,
  harvestShatterFactor,
  sclerotiniaHarvestSettlement,
} from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  settleZonedHarvest,
  type ZonedHarvestSettlement,
} from '../../../src/farmbench/engine/crop-zone-commit.ts';
import {
  type ZoneWithCrop,
  zoneHarvestYieldPerAcre,
} from '../../../src/farmbench/engine/crop-zones.ts';
import {
  type CropStand,
  createCropStand,
  type DailyQualityRecord,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { stoneQualityFactor } from '../../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  shatterLossFactor,
  standingShatterPct,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#zoned-harvest-parity]]
const catalog = await loadCatalogBundle();
const CLOCK = {
  yearIndex: 0,
  day: 280,
  phase: 'afternoon',
  ticks: 0,
} as const;

function catalogCrop(cropId: string) {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  if (crop === undefined) throw new Error(`missing catalog crop ${cropId}`);
  return crop;
}

function standFor(
  cropId: string,
  overrides: Partial<CropStand> = {},
): CropStand {
  const crop = catalogCrop(cropId);
  const gddTarget = crop.gdd.to_maturity_c_days;
  const yieldUnit = crop.yield_ceiling?.unit.split('/')[0] ?? 'bu';
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop.gdd.base_c,
      gddTarget,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 50,
      yieldUnit,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: gddTarget,
    biologicalYieldPerAcre: crop.yield_ceiling?.quantity ?? 50,
    ...overrides,
  };
}

function maturityRecord(day: number, growthGdd: number): DailyQualityRecord {
  return {
    day,
    yearIndex: 0,
    tickCount: 4,
    waterQuality: 1,
    nutrientQuality: 1,
    thermalQuality: 1,
    pestQuality: 1,
    physicalQuality: 1,
    managementQuality: 1,
    dailyQuality: 1,
    growthGdd,
  };
}

const BLOOM_SPRAY_TICK = 796; // day 200, afternoon: inside the stand window

function bloomSprayOrder(): WorkOrderState {
  return {
    id: 'WO-BLOOM-SPRAY',
    operation: 'spray',
    fieldId: 'F-001',
    acres: 40,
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
    lastProgressTick: BLOOM_SPRAY_TICK,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId: 'insecticide-generic',
      growthStageAtApplication: 'flowering',
    },
  } as unknown as WorkOrderState;
}

function foragingApiary(): FarmState['apiary'] {
  return [
    {
      colony: {
        id: 'C-1',
        healthPct: 100,
        population: 10_000,
        honeyKg: 10,
        miteLevel: 0,
      },
      valueCents: 0,
    },
  ];
}

/**
 * Zoned world with one zone covering the whole 40-acre field, field soil on
 * the zone (so the over-N overlay reads the same soil as the whole-field path)
 * and neutral compaction/stone so the whole-field soil-grading factor is 1.
 */
function zonedState(
  stand: CropStand,
  options: {
    readonly apiary?: FarmState['apiary'];
    readonly workOrders?: readonly WorkOrderState[];
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    apiary: options.apiary ?? [],
    workOrders: [...(options.workOrders ?? [])],
    fields: [
      {
        ...field,
        stoneLoad: 0,
        compaction: 0,
        rootingDepthCm: 60,
        zones: [
          {
            id: 'Z-01',
            acres: field.acres,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
        zoneSoils: { 'Z-01': field.soil },
        zoneHistories: {},
        fieldHistory: [],
      },
    ],
    machinery: { ...base.machinery, machines: [] },
  };
}

function zonedSettlement(
  state: FarmState,
  cropId: string,
  seed: string,
): ZonedHarvestSettlement {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing test field');
  const zone = field.zones?.[0] as ZoneWithCrop | undefined;
  if (zone?.cropStand === undefined) throw new Error('missing test zone stand');
  return settleZonedHarvest({
    state,
    order: {
      id: 'WO-ZONE-PARITY',
      operation: 'harvest',
      fieldId: field.id,
      acres: zone.acres,
      zones: [{ id: zone.id, acres: zone.acres }],
      machineId: null,
      effectData: { kind: 'harvest_crop', cropId },
      status: 'complete',
    } as unknown as WorkOrderState,
    field,
    zone,
    stand: zone.cropStand,
    crop: catalogCrop(cropId),
    acres: zone.acres,
    referencePriceCentsPerUnit:
      catalogCrop(cropId).base_price?.amount_cents ?? 0,
    clock: CLOCK,
    seed,
  });
}

function wholeFieldFactor(
  state: FarmState,
  stand: CropStand,
  cropId: string,
  seed: string,
): number {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing test field');
  const crop = catalogCrop(cropId);
  const withStand: FarmState = {
    ...state,
    fields: [{ ...field, cropStand: stand }],
  };
  const completedField = withStand.fields[0];
  if (completedField === undefined) throw new Error('missing completed field');
  const order = {
    id: 'WO-WHOLE-PARITY',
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
    effectData: { kind: 'harvest_crop', cropId },
  } as unknown as WorkOrderState;
  const next = applyHarvestCompletion(
    withStand,
    order,
    { kind: 'harvest_crop', cropId },
    completedField,
    0,
    crop,
    CLOCK,
    catalog.grainHandling,
    seed,
  );
  const lot = next.inventory.at(-1);
  if (lot === undefined) throw new Error('whole-field harvest minted no lot');
  // Settlement stores whole cents per unit, so compare at that resolution.
  return Math.round((lot.valueCents / lot.quantity) * 100) / 100;
}

describe('zoned harvest parity: sclerotinia', () => {
  test('a zoned dry-bean stand settles the same sclerotinia value factor as the whole field', () => {
    const seed = 'zoned-parity-sclerotinia';
    const clean = zonedSettlement(
      zonedState(standFor('dry_bean')),
      'dry_bean',
      seed,
    );
    const stand = standFor('dry_bean', {
      infectionPressure: 0.2,
      leafWetnessHours: 20,
      predictedFloweringDay: 180,
    });
    const state = zonedState(stand);
    const infected = zonedSettlement(state, 'dry_bean', seed);
    // pressure 0.2 x wetness share 1 -> the profile's 25% max loss band.
    expect(infected.valueFactor / clean.valueFactor).toBeCloseTo(0.95, 10);
    // Same stand through the whole-field settlement: the per-unit value is the
    // reference price times the settlement factor (no combine dockage here).
    const reference = catalogCrop('dry_bean').base_price?.amount_cents ?? 0;
    expect(Math.round(reference * infected.valueFactor) / 100).toBeCloseTo(
      wholeFieldFactor(state, stand, 'dry_bean', seed) / 100,
      2,
    );
    expect(infected.gradeCeiling).toBeNull();
  });

  test('sclerotinia protects inside the flowering window and caps grade outside it', () => {
    const stand = standFor('dry_bean', {
      infectionPressure: 0.6,
      leafWetnessHours: 20,
      predictedFloweringDay: 180,
    });
    const unsprayed = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [],
    });
    expect(unsprayed.diseasePressure).toBeCloseTo(0.6, 10);
    // Pressure 0.6 is above the 0.55 timing band: a missed protectant window
    // downgrades the grade to sample, but the value loss stays inside the
    // profile's 25% cap: 1 - 0.6 * 0.25 = 0.85.
    expect(unsprayed.diseaseFactor).toBeCloseTo(0.85, 10);
    expect(unsprayed.diseaseGrade).toBe('sample');
    const protectedRow = sclerotiniaHarvestSettlement({
      cropId: 'dry_bean',
      stand,
      sprays: [{ productId: 'fungicide-generic', completedOrdinal: 175 }],
    });
    // 1 - (1 - 0.85) * (1 - 0.6) = 0.94: the published efficacy share.
    expect(protectedRow.sprayedProtectant).toBe(true);
    expect(protectedRow.diseaseFactor).toBeCloseTo(0.94, 10);
    const neutral = sclerotiniaHarvestSettlement({
      cropId: 'corn',
      stand,
      sprays: [],
    });
    expect(neutral).toEqual({
      diseaseFactor: 1,
      diseaseGrade: null,
      diseasePressure: 0,
      sprayedProtectant: false,
    });
  });
});

describe('zoned harvest parity: pollination and bee hazard', () => {
  test('no hives keeps the whole-field pollination baseline and hives raise it', () => {
    const state = zonedState(standFor('dry_bean'));
    const weather = dailyWeather('zoned-parity-pollination', CLOCK.day);
    const bare = harvestPollinationValueFactor({
      state,
      fieldId: 'F-001',
      cropId: 'dry_bean',
      acres: 40,
      clock: CLOCK,
      weather,
    });
    // 0.6 pollination sensitivity with zero coverage: 1 - 0.15 * 0.6.
    expect(bare).toBeCloseTo(0.91, 10);
    const withHives = harvestPollinationValueFactor({
      state: { ...state, apiary: foragingApiary() },
      fieldId: 'F-001',
      cropId: 'dry_bean',
      acres: 40,
      clock: CLOCK,
      weather,
    });
    expect(withHives).toBeGreaterThan(bare);
    // A crop with no pollination requirement stays neutral.
    expect(
      harvestPollinationValueFactor({
        state,
        fieldId: 'F-001',
        cropId: 'potato',
        acres: 40,
        clock: CLOCK,
        weather,
      }),
    ).toBe(1);
  });

  test('a bloom insecticide with foraging colonies prices 0.88 on both paths', () => {
    const seed = 'zoned-parity-bee-hazard';
    const stand = standFor('dry_bean', {
      infectionPressure: 0.2,
      leafWetnessHours: 20,
      predictedFloweringDay: 180,
    });
    const withSpray = zonedState(stand, {
      apiary: foragingApiary(),
      workOrders: [bloomSprayOrder()],
    });
    const withoutSpray = zonedState(stand, { apiary: foragingApiary() });
    const sprayed = zonedSettlement(withSpray, 'dry_bean', seed);
    const unsprayed = zonedSettlement(withoutSpray, 'dry_bean', seed);
    expect(sprayed.valueFactor / unsprayed.valueFactor).toBeCloseTo(0.88, 10);
    const reference = catalogCrop('dry_bean').base_price?.amount_cents ?? 0;
    expect(Math.round(reference * sprayed.valueFactor) / 100).toBeCloseTo(
      wholeFieldFactor(withSpray, stand, 'dry_bean', seed) / 100,
      2,
    );
  });
});

describe('zoned harvest parity: shatter', () => {
  test('a zone with no hives, no disease and >= 11% moisture is unchanged', () => {
    const settlement = zonedSettlement(
      zonedState(standFor('corn')),
      'corn',
      'zoned-parity-unchanged',
    );
    expect(settlement.moisturePct).not.toBeNull();
    expect(settlement.moisturePct as number).toBeGreaterThanOrEqual(11);
    expect(settlement.shatterFactor).toBe(1);
    // Corn has no pollination requirement, no sclerotinia block and no delay,
    // so every covered adjustment is neutral.
    expect(settlement.valueFactor).toBe(1);
  });

  test('soybean combines the calibrated moisture curve with standing shatter', () => {
    const biologicalYieldPerAcre = 70;
    const standingFactor = 1 - standingShatterPct(20) / 100;
    const belowThreshold = harvestShatterFactor({
      cropId: 'soybean',
      harvestMoisturePct: 9,
      daysDelayed: 20,
      biologicalYieldPerAcre,
      isProduceHarvest: false,
    });
    expect(belowThreshold).toBeCloseTo(
      Math.max(
        0.5,
        1 -
          Math.min(
            0.5,
            soybeanShatterBushelsPerAcre(9) / biologicalYieldPerAcre,
          ),
      ) * standingFactor,
      10,
    );
    expect(belowThreshold).toBeLessThan(1);
    for (const moisturePct of [11, 12, 15.5]) {
      expect(
        harvestShatterFactor({
          cropId: 'soybean',
          harvestMoisturePct: moisturePct,
          daysDelayed: 0,
          biologicalYieldPerAcre,
          isProduceHarvest: false,
        }),
      ).toBe(1);
    }
  });

  test('generic shatter follows the delay/dryness curve and produce never shatters', () => {
    expect(
      harvestShatterFactor({
        cropId: 'corn',
        harvestMoisturePct: 14,
        daysDelayed: 0,
        biologicalYieldPerAcre: 220,
        isProduceHarvest: false,
      }),
    ).toBe(1);
    expect(
      harvestShatterFactor({
        cropId: 'corn',
        harvestMoisturePct: 14,
        daysDelayed: 20,
        biologicalYieldPerAcre: 220,
        isProduceHarvest: false,
      }),
    ).toBeCloseTo(shatterLossFactor(14, 20), 10);
    expect(
      harvestShatterFactor({
        cropId: 'pumpkin',
        harvestMoisturePct: 9,
        daysDelayed: 20,
        biologicalYieldPerAcre: 25_000,
        isProduceHarvest: true,
      }),
    ).toBe(1);
    expect(
      harvestShatterFactor({
        cropId: 'corn',
        harvestMoisturePct: null,
        daysDelayed: 20,
        biologicalYieldPerAcre: 220,
        isProduceHarvest: false,
      }),
    ).toBe(1);
  });

  test('the zoned settlement folds shatter into the field-loss share', () => {
    const gdd = catalogCrop('corn').gdd.to_maturity_c_days;
    const stand = standFor('corn', {
      qualityHistory: [maturityRecord(130, gdd)],
    });
    const settlement = zonedSettlement(
      zonedState(stand),
      'corn',
      'zoned-parity-shatter',
    );
    expect(settlement.daysDelayed).toBeGreaterThan(0);
    const expected = harvestShatterFactor({
      cropId: 'corn',
      harvestMoisturePct: settlement.moisturePct,
      daysDelayed: settlement.daysDelayed,
      biologicalYieldPerAcre:
        zoneHarvestYieldPerAcre(stand).biologicalYieldPerAcre,
      isProduceHarvest: false,
    });
    expect(settlement.shatterFactor).toBeCloseTo(expected, 10);
    expect(settlement.shatterFactor).toBeLessThan(1);
    expect(settlement.fieldLossPct).toBeGreaterThanOrEqual(
      (1 - settlement.shatterFactor) * 100 - 1e-9,
    );
  });
});

describe('zoned harvest parity: grid quality residual', () => {
  test('a burned zone settles lower yield and grade, even after recovery', () => {
    const base = zonedState(standFor('corn'));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing test field');
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new Error('missing test zone');
    const withQuality = (
      qDay: number,
      seasonQDay: number,
      seasonQDayByZone: number,
    ): FarmState => ({
      ...base,
      gridQuality: {
        fields: {
          [field.id]: {
            qDay,
            qDayByZone: { [zoneId]: qDay },
            seasonQDay,
            seasonQDayByZone: { [zoneId]: seasonQDayByZone },
            seasonDays: 40,
            yearIndex: CLOCK.yearIndex,
            day: CLOCK.day,
            checksum: 'grid-residual',
          },
        },
      },
    });
    const clean = zonedSettlement(
      withQuality(1, 1, 1),
      'corn',
      'zoned-grid-residual',
    );
    // The last Night has recovered (qDay 1) but the season mean remembers the
    // burn: harvest must still price the zone residual (0.8 / 1.0).
    const burned = zonedSettlement(
      withQuality(1, 1, 0.8),
      'corn',
      'zoned-grid-residual',
    );
    expect(burned.harvestedYieldPerAcre).toBeLessThan(
      clean.harvestedYieldPerAcre,
    );
    expect(burned.valueFactor).toBeLessThanOrEqual(clean.valueFactor);
    expect(burned.harvestedYieldPerAcre).toBeCloseTo(
      clean.harvestedYieldPerAcre * 0.8,
      1,
    );
  });
});

describe('zoned harvest parity: stone dockage', () => {
  test('the stone load settles once through the grading value factor', () => {
    const base = zonedState(standFor('dry_bean'));
    const stony: FarmState = {
      ...base,
      fields: base.fields.map((field) => ({ ...field, stoneLoad: 2 })),
    };
    const seed = 'zoned-parity-stone';
    const clean = zonedSettlement(base, 'dry_bean', seed);
    const settlement = zonedSettlement(stony, 'dry_bean', seed);
    // The stone dockage enters the shared soil-grading value factor exactly
    // once, rather than also hair-cutting the harvested quantity.
    expect(settlement.valueFactor / clean.valueFactor).toBeCloseTo(
      stoneQualityFactor(2, 'dry_bean'),
      5,
    );
    expect(settlement.stoneDockage).toBeGreaterThan(0);
  });
});
