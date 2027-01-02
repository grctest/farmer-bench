/** Regression coverage for the crops/potato entity-readiness implementation (F-01..F-09). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  advanceStoredCropQuality,
  fieldCropQuality,
  harvestQualityOverlay,
  potatoCellarRotSharePct,
  potatoCureBand,
  potatoCureOutcome,
  potatoCurePhase,
  rootCellarConditionMultiplier,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { InventoryLotState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingSoilTempGate,
  contractSettlementDecision,
  soilTemperatureGate,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function baseState(): FarmState {
  return buildStartingState(requireCatalog());
}

const POTATO_STAND = {
  cumulativeQuality: 0.95,
  plantingYear: 0,
  stage: 'mature',
  gddAccrued: 1350,
  gddTarget: 1350,
  qualityHistory: [],
} as const;

function potatoField(overrides: Record<string, unknown> = {}) {
  const field = baseState().fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...field,
    soil: { ...field.soil, temperatureC: 14, nitrogenKgHa: 200 },
    stoneLoad: 0,
    ...overrides,
  } as FarmState['fields'][number];
}

function potatoLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-POTATO',
    productId: 'potato',
    quantity: 10_000,
    unit: 'cwt',
    valueCents: 12_000_000,
    grade: 'US No. 1',
    storageQuality: {
      cropId: 'potato',
      handlingClass: 'root',
      storability: 0.93,
      storageLossPct: 0,
      storedYearIndex: 0,
      storedDay: 1,
      curingDays: 14,
    },
    ...overrides,
  };
}

describe('F-01 one contract decision for harvest valuation and sale', () => {
  test('an unsigned potato lot books the fallback but discloses the strict sale gate', () => {
    const unsigned = contractSettlementDecision('potato', false);
    expect(unsigned.settlementMode).toBe('spot_fallback');
    expect(unsigned.factor).toBe(0.8);
    expect(unsigned.saleMode).toBe('no_contract');
    expect(unsigned.saleRequiresSignedBuyer).toBe(true);
    const signed = contractSettlementDecision('potato', true);
    expect(signed.settlementMode).toBe('contract');
    expect(signed.factor).toBe(1);
    expect(signed.saleMode).toBe('contract');
    expect(signed.saleRequiresSignedBuyer).toBe(false);
  });

  test('sale settlement refuses unsigned potato and pays a signed buyer', () => {
    const unsigned = settledLotPriceCents({
      quantity: 100,
      valueCentsPerUnit: 500,
      marketPriceCentsPerUnit: 600,
      grade: 'US No. 1',
      cropId: 'potato',
    });
    expect(unsigned.refusal?.code).toBe('NO_CONTRACT');
    const signed = settledLotPriceCents({
      quantity: 100,
      valueCentsPerUnit: 500,
      marketPriceCentsPerUnit: 600,
      grade: 'US No. 1',
      cropId: 'potato',
      hasStateSignedBuyer: true,
    });
    expect(signed.refusal).toBeUndefined();
    expect(signed.priceCentsPerUnit).toBe(500);
  });
});

describe('F-02 cure band and temporal cure clock', () => {
  test('the cure band is 13-16 C and is not punished as warm storage', () => {
    expect(potatoCureBand()).toEqual({
      temperatureC: { min: 13, max: 16 },
      relativeHumidityPct: { min: 90, max: 95 },
      days: { min: 10, max: 14 },
    });
    expect(rootCellarConditionMultiplier(14, 92, 0, 0, true)).toBe(1);
    expect(rootCellarConditionMultiplier(14, 92, 0, 0, false)).toBeGreaterThan(
      1,
    );
    expect(rootCellarConditionMultiplier(16, 95, 0, 0, true)).toBe(1);
    expect(rootCellarConditionMultiplier(20, 95, 0, 0, true)).toBeGreaterThan(
      1,
    );
  });

  test('rot does not accrue during the cure and does after it', () => {
    expect(
      potatoCellarRotSharePct({
        elapsedDays: 12,
        curingDays: 14,
        temperatureC: 14,
        relativeHumidityPct: 95,
      }),
    ).toBe(0);
    const warmAfter = potatoCellarRotSharePct({
      elapsedDays: 25,
      curingDays: 14,
      temperatureC: 14,
      relativeHumidityPct: 95,
    });
    const coolAfter = potatoCellarRotSharePct({
      elapsedDays: 25,
      curingDays: 14,
      temperatureC: 6,
      relativeHumidityPct: 95,
    });
    expect(warmAfter).toBeGreaterThan(coolAfter);
  });

  test('the Night pass persists the cure clock and keeps cellar rot at zero mid-cure', () => {
    const lot = potatoLot();
    const clock = { yearIndex: 0, day: 12, phase: 'night', tick: 1 } as never;
    const advanced = advanceStoredCropQuality([lot], clock)[0];
    expect(advanced?.storageQuality?.cureElapsedDays).toBe(11);
    expect(advanced?.storageQuality?.cellarRotPct ?? 0).toBe(0);
    const phase = potatoCurePhase({ elapsedDays: 11, curingDays: 14 });
    expect(phase.phase).toBe('curing');
    expect(phase.cureDaysRemaining).toBe(3);
  });
});

describe('F-03 potato harvest window is enforced', () => {
  test('harvest before Aug 15 or after Oct 15 is blocked; mid-window is allowed', () => {
    const state = baseState();
    const potato = requireCatalog().crops.crops.find(
      (crop) => crop.id === 'potato',
    );
    if (potato === undefined) throw new Error('missing potato catalog');
    const early = {
      ...state,
      clock: { ...state.clock, day: 100 },
    };
    const inWindow = {
      ...state,
      clock: { ...state.clock, day: 200 },
    };
    const late = {
      ...state,
      clock: { ...state.clock, day: 320 },
    };
    expect(harvestWindowBlock(early, 'F-001', potato)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
    expect(harvestWindowBlock(inWindow, 'F-001', potato)).toBeNull();
    expect(harvestWindowBlock(late, 'F-001', potato)?.code).toBe(
      'OUTSIDE_HARVEST_WINDOW',
    );
  });
});

describe('F-04 early-lift cap is reachable from the mature gate', () => {
  test('a 0.95-GDD early lift caps at US No. 2; full maturity earns US No. 1', () => {
    const base = {
      soilTempC: 12,
      daysDelayed: 0,
      blightPressure: 0.05,
      cumulativeQuality: 0.9,
    };
    expect(potatoCureOutcome({ ...base, daysBeforeMaturity: 6 }).grade).toBe(
      'US No. 2',
    );
    expect(potatoCureOutcome({ ...base, daysBeforeMaturity: 0 }).grade).toBe(
      'US No. 1',
    );
  });

  test('a real early potato lift reports earlyLiftDays, sale gate and US No. 2', () => {
    const bundle = requireCatalog();
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const { zones: _zones, zoneSoils: _zoneSoils, ...fieldBase } = field;
    const stand = {
      id: 'STAND-EARLY',
      cropId: 'potato',
      stage: 'mature',
      plantingDay: 100,
      plantingYear: 0,
      gddTarget: 1350,
      gddAccrued: 1282.5,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 550,
      yieldUnit: 'cwt',
      cumulativeQuality: 0.95,
      dailyQuality: 1,
      qualityHistory: [{ day: 180, yearIndex: 0, growthGdd: 10 }],
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 1200,
        harvestCostCentsPerUnit: 120,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    };
    const withMachine = {
      machineId: 'M-PH2',
      equipmentId: 'potato_harvester_2row',
      condition: 100,
      engineHours: 0,
      resaleValueCents: 1_000_000,
      fullConditionValueCents: 1_000_000,
      outOfService: false,
    };
    const planted = {
      ...state,
      clock: { ...state.clock, day: 200, ticks: 796, phase: 'afternoon' },
      fields: [
        {
          ...fieldBase,
          id: 'F-001',
          trafficable: true,
          soil: { ...fieldBase.soil, temperatureC: 12 },
          stoneLoad: 0,
          cropStand: stand,
        },
      ],
      machinery: {
        ...state.machinery,
        machines: [...state.machinery.machines, withMachine],
      },
    } as unknown as FarmState;
    const order = {
      id: 'WO-EARLY',
      operation: 'harvest',
      fieldId: 'F-001',
      acres: 40,
      machineId: 'M-PH2',
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 2,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop', cropId: 'potato' },
    };
    const after = applyCropWorkOrderCompletion(
      planted,
      order as never,
      bundle.crops,
      { ...planted.clock, phase: 'afternoon' },
      bundle.grainHandling,
      'potato-impl',
    );
    const lot = after.inventory.find((item) => item.id === 'L-WO-EARLY');
    expect(lot?.grade).toBe('US No. 2');
    expect(lot?.harvestReport?.earlyLiftDays).toBe(7);
    expect(lot?.harvestReport?.contractSettlementMode).toBe('spot_fallback');
    expect(lot?.harvestReport?.contractSaleMode).toBe('no_contract');
    expect(lot?.harvestReport?.saleRequiresSignedBuyer).toBe(true);
  });
});

describe('F-05 digger type and stone state reach the bruise grade', () => {
  test('a non-potato digger bruises more than the scoped potato harvester', () => {
    const common = {
      cropId: 'potato',
      stand: POTATO_STAND,
      field: potatoField({ stoneLoad: 1 }),
      daysDelayed: 0,
      yearIndex: 0,
      day: 200,
    };
    const scoped = harvestQualityOverlay({
      ...common,
      diggerTypeId: 'potato_harvester_2row',
      stoneStatePct: 6,
    });
    const generic = harvestQualityOverlay({
      ...common,
      diggerTypeId: 'combine_class7',
      stoneStatePct: 6,
    });
    expect(generic.grade).not.toBe(scoped.grade);
    expect(generic.grade).toBe('US No. 2');
  });
});

describe('F-06 blight pressure peak is persisted and used at harvest', () => {
  test('the field record ratchets to the season peak and survives a dry night', () => {
    const first = fieldCropQuality('potato', 0.75, undefined, 180);
    expect(first.peakBlightPressure).toBe(0.75);
    expect(first.peakBlightDay).toBe(180);
    const dry = fieldCropQuality('potato', 0.05, first, 210);
    expect(dry.blightPressure).toBe(0.05);
    expect(dry.peakBlightPressure).toBe(0.75);
    expect(dry.peakBlightDay).toBe(180);
  });

  test('field status publishes the persisted peak and harvest grades on it', () => {
    const field = potatoField({
      cropQuality: {
        cropId: 'potato',
        blightPressure: 0.05,
        peakBlightPressure: 0.9,
        peakBlightDay: 180,
      },
      cropStand: {
        id: 'STAND-POTATO',
        cropId: 'potato',
        stage: 'mature',
        plantingDay: 100,
        plantingYear: 0,
        gddTarget: 1350,
        gddAccrued: 1350,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 550,
        yieldUnit: 'cwt',
        cumulativeQuality: 0.95,
        dailyQuality: 1,
        qualityHistory: [],
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 1200,
          harvestCostCentsPerUnit: 120,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      },
    } as never);
    const state = { ...baseState(), fields: [field] };
    const status = findTool('get_field_status');
    if (status === undefined) throw new Error('missing get_field_status');
    const result = status.invoke(
      state,
      { field_ids: [field.id], include_zones: false },
      { catalog: requireCatalog() },
    );
    const row = (result.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(row?.['peakBlightPressure']).toBe(0.9);
    expect(row?.['blightPressure']).toBe(0.05);

    const overlay = harvestQualityOverlay({
      cropId: 'potato',
      stand: POTATO_STAND,
      field,
      daysDelayed: 0,
      yearIndex: 0,
      day: 210,
    });
    // Even with a dry final night, the season peak drives the sample cap.
    expect(overlay.grade).toBe('sample');
  });
});

describe('F-07 structured cure band is published', () => {
  test('get_crop_guide exposes the cure band and potato grade ladder', () => {
    const guide = findTool('get_crop_guide');
    if (guide === undefined) throw new Error('missing get_crop_guide');
    const result = guide.invoke(
      baseState(),
      { crop: 'potato' },
      { catalog: requireCatalog() },
    );
    const data = result.data as {
      cropGuide: {
        cure?: {
          temperatureC: { min: number; max: number };
          relativeHumidityPct: { min: number; max: number };
          days: { min: number; max: number };
        };
        gradeDiscounts?: Record<string, number>;
      };
    };
    expect(data.cropGuide.cure?.temperatureC).toEqual({ min: 13, max: 16 });
    expect(data.cropGuide.cure?.relativeHumidityPct).toEqual({
      min: 90,
      max: 95,
    });
    expect(data.cropGuide.cure?.days).toEqual({ min: 10, max: 14 });
    expect(data.cropGuide.gradeDiscounts?.['US No. 2']).toBeGreaterThanOrEqual(
      0.1,
    );
  });
});

describe('F-08 whole-field cold seedbed uses the one soil-temperature gate', () => {
  test('the potato gate helpers agree at 7.2 C', () => {
    expect(soilTemperatureGate('potato', 7.1)).toBe(false);
    expect(calibratedPlantingSoilTempGate('potato', 7.1)).toBe(false);
    expect(soilTemperatureGate('potato', 7.3)).toBe(true);
    expect(calibratedPlantingSoilTempGate('potato', 7.3)).toBe(true);
  });

  test('whole-field potato planting refuses a 7.1 C seedbed and accepts 7.3 C', () => {
    const catalog = requireCatalog();
    const state = baseState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const { zones: _zones, zoneSoils: _zoneSoils, ...fieldBase } = field;
    const base = {
      ...state,
      clock: { ...state.clock, day: 100, ticks: 396 },
      fields: [{ ...fieldBase, id: 'F-001' }],
      inventory: [
        ...state.inventory,
        {
          id: 'L-SEED-POT',
          productId: 'seed-potato',
          quantity: 100_000,
          unit: 'lb',
          valueCents: 1_000_000,
          seedLot: {
            lotKey: 'K1',
            purity: 1,
            traitLicensed: true,
            certified: true,
            productId: 'seed-potato',
          },
        },
      ],
    } as unknown as FarmState;
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('missing plant_field');
    const coldState = {
      ...base,
      fields: [
        {
          ...base.fields[0],
          soil: { ...base.fields[0]!.soil, temperatureC: 7.1 },
        },
      ],
    } as FarmState;
    const cold = tool.invoke(
      coldState,
      {
        fieldId: 'F-001',
        cropId: 'potato',
        seedUnits: 100_000,
        frostOverride: true,
      },
      { seed: 'potato-impl', catalog },
    );
    expect(cold.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    expect(
      (cold.data as { minGerminationTempC: number }).minGerminationTempC,
    ).toBe(7.2);
    const warmState = {
      ...base,
      fields: [
        {
          ...base.fields[0],
          soil: { ...base.fields[0]!.soil, temperatureC: 7.3 },
        },
      ],
    } as FarmState;
    const warm = tool.invoke(
      warmState,
      {
        fieldId: 'F-001',
        cropId: 'potato',
        seedUnits: 100_000,
        frostOverride: true,
      },
      { seed: 'potato-impl', catalog },
    );
    expect(warm.code).toBe('OK');
    const warnings = (warm.data as { warnings?: string[] }).warnings ?? [];
    expect(warnings.some((w) => w.startsWith('cold_seedbed'))).toBe(false);
  });
});

describe('F-09 potato US No. 2 grade spread is visible in settlement', () => {
  test('a US No. 2 potato lot settles at least 10% below US No. 1', () => {
    const input = {
      quantity: 100,
      marketPriceCentsPerUnit: 1200,
      basePriceCentsPerUnit: 1200,
      cropId: 'potato',
      hasStateSignedBuyer: true,
    };
    const grade1 = settledLotPriceCents({ ...input, grade: 'US No. 1' });
    const grade2 = settledLotPriceCents({ ...input, grade: 'US No. 2' });
    expect(grade1.refusal).toBeUndefined();
    expect(grade2.refusal).toBeUndefined();
    expect(grade2.priceCentsPerUnit).toBeLessThanOrEqual(
      Math.round(grade1.priceCentsPerUnit * 0.9),
    );
  });
});
