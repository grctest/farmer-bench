/** Acceptance regressions for the alfalfa entity-readiness fixes (ALF-01..14). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  canonicalForageInventoryLotId,
  canonicalForageLotId,
} from '../../../src/farmbench/core/ids.ts';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import {
  applyCropWorkOrderCompletion,
  excessNitrogenHarvestOverlay,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  applyCropNutrientUptake,
  settleCropNutrientsAtHarvest,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import {
  advanceStoredCropQuality,
  alfalfaForageQuality,
  alfalfaStandAgeFactor,
  harvestQualityOverlay,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  forageFor,
  forageLotSaleBlockReason,
  WET_BALING_SEVERE_MOISTURE_PCT,
} from '../../../src/farmbench/engine/forage.ts';
import {
  estimateHayHarvestMoisturePct,
  moistureCoupledHarvestLossPct,
} from '../../../src/farmbench/engine/harvest-moisture.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  DEFAULT_PRICE_PROFILES,
  seasonalMarketFactor,
} from '../../../src/farmbench/engine/markets.ts';
import { cropNitrogenFixationFraction } from '../../../src/farmbench/engine/nutrient-demand.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  alfalfaForageStageForGdd,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  specialtyIdentityGates,
  specialtyProgrammeTerms,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import { assertForageState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractSettlementMode,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-alfalfa]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function weatherDay(precipMm: number, relativeHumidityPct = 50) {
  return {
    day: 1,
    tMinC: 14,
    tMaxC: 24,
    precipMm,
    et0Mm: 3,
    solarMj: 15,
    windMs: 3,
    windDirectionDeg: 180,
    relativeHumidityPct,
  };
}

function alfalfaStand(overrides: Record<string, unknown> = {}) {
  const base = createCropStand({
    cropId: 'alfalfa',
    baseTempC: 5,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay: 220,
    plantingYear: 0,
    vernalizationIncluded: false,
    vernalizationHours: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 6,
    yieldUnit: 't',
  });
  return {
    ...base,
    valuation: {
      kind: 'perennial' as const,
      referencePriceCentsPerUnit: 15_000,
      harvestCostCentsPerUnit: 500,
      expectedCutsPerYear: 4,
      standLifeYears: 4,
      establishmentCostCentsPerAcre: 30_000,
    },
    ...overrides,
  };
}

function withAlfalfa(
  state: FarmState,
  overrides: Record<string, unknown> = {},
) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('fixture has no field');
  const stand = alfalfaStand(overrides);
  return {
    state: {
      ...state,
      fields: [{ ...field, cropStand: stand }, ...state.fields.slice(1)],
    },
    field: { ...field, cropStand: stand },
  };
}

function harvestOrder(field: FarmState['fields'][number]): WorkOrderState {
  return {
    id: 'WO-ALF-HARVEST',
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
    effectData: { kind: 'harvest_crop', cropId: 'alfalfa' },
  };
}

function matureAlfalfa(day = 152, _seed = 'seed-1') {
  const fixture = requireCatalog();
  const base = buildStartingState(fixture);
  const scenario = withAlfalfa(base, {
    stage: 'mature',
    gddAccrued: 1000,
    cumulativeQuality: 0.96,
    biologicalYieldPerAcre: 6,
  });
  const clock = { ...initialClock(), day };
  return {
    fixture,
    clock,
    state: { ...scenario.state, clock },
    field: scenario.field,
  };
}

describe('ALF-01 hay harvest moisture reaches settlement', () => {
  test('a dry window cures hay into the ideal band', () => {
    const moisture = estimateHayHarvestMoisturePct({
      idealMoisturePct: 15,
      safeMoisturePct: 18,
      typicalMoisturePct: 30,
      weatherDays: [0, 1, 2, 3].map((index) => weatherDay(0, 45 + index)),
      relativeHumidityPct: [45, 46, 47, 48],
    });
    expect(moisture).toBeGreaterThanOrEqual(14);
    expect(moisture).toBeLessThanOrEqual(16);
  });

  test('rain before the cut pushes moisture past the safe band and adds loss', () => {
    const rain = estimateHayHarvestMoisturePct({
      idealMoisturePct: 15,
      safeMoisturePct: 18,
      typicalMoisturePct: 30,
      weatherDays: [
        weatherDay(0),
        weatherDay(30),
        weatherDay(0),
        weatherDay(0),
      ],
      relativeHumidityPct: [45, 90, 50, 50],
    });
    expect(rain).toBeGreaterThan(18);
    expect(
      moistureCoupledHarvestLossPct({
        moisturePct: rain,
        safeMoisturePct: 18,
        dryShatterMoisturePct: 0,
        daysDelayed: 0,
        baseLossPct: 1,
      }),
    ).toBeGreaterThan(0);
  });

  test('a graded alfalfa cut persists a non-null hay moisture on the lot', () => {
    const scenario = matureAlfalfa();
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      harvestOrder(scenario.field),
      scenario.fixture.crops,
      scenario.clock,
      scenario.fixture.grainHandling,
      'seed-1',
    );
    const lot = harvested.inventory.find(
      (item) => item.id === 'L-WO-ALF-HARVEST',
    );
    expect(lot?.moisturePct).not.toBeNull();
    expect(lot?.moisturePct ?? 0).toBeGreaterThanOrEqual(14);
    expect(lot?.moisturePct ?? 0).toBeLessThanOrEqual(30);
  });
});

describe('ALF-02 wet baling is a hard combustion rejection', () => {
  function windrowState(moisturePct: number) {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const original = base.fields[0];
    if (original === undefined) throw new Error('fixture has no field');
    const stand = alfalfaStand({ stage: 'mature', gddAccrued: 1000 });
    const field = { ...original, cropStand: stand };
    const clock = initialClock();
    const withWindrow: FarmState = {
      ...base,
      fields: [field, ...base.fields.slice(1)],
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: [
            {
              fieldId: field.id,
              cropId: 'alfalfa',
              status: 'curing',
              cutYearIndex: clock.yearIndex,
              cutDay: clock.day,
              moisturePct,
              rainHits: 3,
              qualityPct: 70,
            },
          ],
          lots: [],
          tests: [],
        },
      },
    };
    const order: WorkOrderState = {
      ...harvestOrder(field),
      id: 'WO-FORAGE-BALE',
      acres: 5,
      effectData: {
        kind: 'forage_field',
        operation: 'bale_forage',
        cropId: 'alfalfa',
        storageId: 'barn',
      } as WorkOrderEffectData,
    };
    return { clock, withWindrow, order, field };
  }

  test('a dry windrow bales without heating risk', () => {
    const { clock, withWindrow, order, field } = windrowState(15);
    const result = applyForageWorkOrderCompletion(
      withWindrow,
      order,
      order.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { readonly kind: 'forage_field' }
      >,
      clock,
      'seed-1',
    );
    const lot = forageFor(result)?.lots[0];
    expect(lot).toBeDefined();
    expect(lot?.heatingRisk === true).toBe(false);
    expect(field.id.length).toBeGreaterThan(0);
  });

  test('a 24% windrow is rejected, keeps the windrow and posts a notice', () => {
    const { clock, withWindrow, order } = windrowState(24);
    const result = applyForageWorkOrderCompletion(
      withWindrow,
      order,
      order.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { readonly kind: 'forage_field' }
      >,
      clock,
      'alfalfa-wet',
    );
    expect(forageFor(result)?.lots.length ?? 0).toBe(0);
    expect(forageFor(result)?.fields[0]?.status).toBe('curing');
    expect(
      result.notices.some(
        (notice) =>
          notice.code === 'FORAGE_BALE_BLOCKED' &&
          notice.message.includes('WET_BALING_COMBUSTION_RISK'),
      ),
    ).toBe(true);
    expect(WET_BALING_SEVERE_MOISTURE_PCT).toBe(22);
  });

  test('night heating degrades a wet bale and can void saleability', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const damp: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-FORAGE-WET',
          productId: 'hay',
          quantity: 5_000,
          unit: 'kg',
          valueCents: 50_000,
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: [],
          lots: [
            {
              id: 'FORAGE-WET',
              inventoryLotId: 'L-FORAGE-WET',
              fieldId: base.fields[0]?.id ?? 'F-1',
              cropId: 'alfalfa',
              storageId: 'field',
              harvestedYearIndex: 0,
              harvestedDay: 100,
              moisturePct: 24,
              qualityPct: 61,
              quantityKg: 5_000,
              valueCentsPerKg: 10,
              depleted: false,
            },
          ],
          tests: [],
        },
      },
    };
    const heated = advanceForageNight(damp, initialClock(), 'alfalfa-wet');
    const lot = forageFor(heated)?.lots[0];
    expect(lot?.heatingRisk).toBe(true);
    expect(lot?.qualityPct ?? 100).toBeLessThan(61);
    expect(forageLotSaleBlockReason(heated, 'L-FORAGE-WET')).toBe(
      'WET_BALING_COMBUSTION_RISK',
    );
  });
});

describe('ALF-03 the bale loop mints one graded hay row per cut', () => {
  function baleCut(plantingYear: number, rainHits: number) {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const original = base.fields[0];
    if (original === undefined) throw new Error('fixture has no field');
    const stand = alfalfaStand({
      stage: 'mature',
      gddAccrued: 1000,
      cumulativeQuality: 0.96,
      plantingYear,
    });
    const field = { ...original, cropStand: stand };
    const clock = { ...initialClock(), yearIndex: 3, day: 152 };
    const windrowState: FarmState = {
      ...base,
      clock,
      fields: [field, ...base.fields.slice(1)],
      market: {
        ...base.market,
        pricesCents: { ...(base.market?.pricesCents ?? {}), hay: 18 },
      },
      extendedSystems: {
        ...base.extendedSystems,
        forage: {
          fields: [
            {
              fieldId: field.id,
              cropId: 'alfalfa',
              status: 'ready',
              cutYearIndex: clock.yearIndex,
              cutDay: 152,
              moisturePct: 15,
              rainHits,
              qualityPct: 90,
            },
          ],
          lots: [],
          tests: [],
        },
      },
    };
    const order: WorkOrderState = {
      ...harvestOrder(field),
      id: 'WO-ALF-BALE',
      acres: 4,
      effectData: {
        kind: 'forage_field',
        operation: 'bale_forage',
        cropId: 'alfalfa',
        storageId: 'barn',
      } as WorkOrderEffectData,
    };
    const effectData = order.effectData as Extract<
      NonNullable<WorkOrderState['effectData']>,
      { readonly kind: 'forage_field' }
    >;
    const result = applyForageWorkOrderCompletion(
      windrowState,
      order,
      effectData,
      clock,
      'seed-1',
    );
    const record = forageFor(result)?.lots[0];
    if (record === undefined) throw new Error('bale minted no forage lot');
    const row = result.inventory.find(
      (item) => item.id === record.inventoryLotId,
    );
    return { fixture, windrowState, result, record, row };
  }

  test('a 4th-year cut mints one canonical hay row and holds one-to-one', () => {
    const { result, windrowState, record, row } = baleCut(0, 0);
    expect(record.id).toBe(canonicalForageLotId(record.inventoryLotId));
    expect(record.inventoryLotId).toBe(
      canonicalForageInventoryLotId(3, 152, 0),
    );
    expect(
      result.inventory.filter((item) => item.id === record.inventoryLotId),
    ).toHaveLength(1);
    expect(result.inventory.length).toBe(windrowState.inventory.length + 1);
    expect(row?.productId).toBe('hay');
    expect(row?.quantity).toBe(record.quantityKg);
    expect(row?.grade).toBe('US No. 2');
    expect(() => assertForageState(result)).not.toThrow();
  });

  test('grade reflects stand age and rain and sell_forage prices the row', () => {
    const { fixture, result: young } = baleCut(3, 0);
    const { result: rained } = baleCut(3, 2);
    const { result: old } = baleCut(0, 2);
    const gradeOf = (state: FarmState): string | null | undefined =>
      forageFor(state)?.lots[0]?.inventoryLotId === undefined
        ? undefined
        : state.inventory.find(
            (item) => item.id === forageFor(state)?.lots[0]?.inventoryLotId,
          )?.grade;
    expect(gradeOf(young)).toBe('US No. 1');
    expect(gradeOf(rained)).toBe('US No. 2');
    expect(gradeOf(old)).toBe('sample');
    const priceOf = (state: FarmState): number => {
      const lotId = forageFor(state)?.lots[0]?.inventoryLotId ?? '';
      const sold = tool('sell_forage').invoke(
        state,
        { product: 'hay', quantityKg: 100, lotId },
        { catalog: fixture },
      );
      expect(sold.code).toBe('OK');
      return (sold.data as { priceCentsPerKg: number }).priceCentsPerKg;
    };
    expect(priceOf(old)).toBeLessThan(priceOf(young));
  });

  test('a second provenance record claiming the same row is refused', () => {
    const { result, record, row } = baleCut(0, 0);
    if (row === undefined) throw new Error('bale minted no inventory row');
    const duplicated: FarmState = {
      ...result,
      extendedSystems: {
        ...result.extendedSystems,
        forage: {
          ...(forageFor(result) as NonNullable<ReturnType<typeof forageFor>>),
          lots: [
            ...(forageFor(result)?.lots ?? []),
            { ...record, id: 'FORAGE-DUPLICATE' },
          ],
        },
      },
    };
    expect(() => assertForageState(duplicated)).toThrow(/one-to-one/);
  });
});

function hayLot(overrides: Record<string, unknown> = {}): FarmState {
  const fixture = requireCatalog();
  const base = buildStartingState(fixture);
  return {
    ...base,
    market: {
      ...base.market,
      pricesCents: { ...(base.market?.pricesCents ?? {}), hay: 18 },
    },
    inventory: [
      ...base.inventory,
      {
        id: 'L-HAY-GRADED',
        productId: 'hay',
        quantity: 1000,
        unit: 'kg',
        valueCents: 18_000,
        grade: 'US No. 1',
        storageQuality: {
          cropId: 'alfalfa',
          storability: 0.9,
          storageLossPct: 0,
          storedYearIndex: 0,
          storedDay: 1,
        },
        ...overrides,
      },
    ],
  };
}

describe('ALF-04 forage sales honour grade, spoilage and cannot be caller-priced', () => {
  test('a lower grade pays strictly less than US No. 1', () => {
    const price = (grade: string) =>
      settledLotPriceCents({
        quantity: 100,
        valueCents: 3_000_000,
        grade,
        marketPriceCentsPerUnit: 18_000,
      }).priceCentsPerUnit;
    expect(price('sample')).toBeLessThan(price('US No. 1'));
    expect(price('US No. 2')).toBeLessThan(price('US No. 1'));
  });

  test('sell_forage prices a sample lot below a US No. 1 lot', () => {
    const fixture = requireCatalog();
    const clean = tool('sell_forage').invoke(
      hayLot(),
      { product: 'hay', quantityKg: 100, lotId: 'L-HAY-GRADED', price: 9999 },
      { catalog: fixture },
    );
    const sample = tool('sell_forage').invoke(
      hayLot({ grade: 'sample' }),
      { product: 'hay', quantityKg: 100, lotId: 'L-HAY-GRADED', price: 9999 },
      { catalog: fixture },
    );
    expect(clean.code).toBe('OK');
    expect(sample.code).toBe('OK');
    const cleanPrice = (clean.data as { priceCentsPerKg: number })
      .priceCentsPerKg;
    const samplePrice = (sample.data as { priceCentsPerKg: number })
      .priceCentsPerKg;
    expect(samplePrice).toBeLessThan(cleanPrice);
    expect(cleanPrice).toBeLessThan(9999);
  });

  test('a spoiled lot pays less than the same-grade dry control', () => {
    const fixture = requireCatalog();
    const spoiled = hayLot({
      storageQuality: {
        cropId: 'alfalfa',
        storability: 0.5,
        storageLossPct: 0.2,
        storedYearIndex: 0,
        storedDay: 1,
      },
    });
    const result = tool('sell_forage').invoke(
      spoiled,
      { product: 'hay', quantityKg: 100, lotId: 'L-HAY-GRADED' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const price = (result.data as { priceCentsPerKg: number }).priceCentsPerKg;
    expect(price).toBeLessThan(18);
  });
});

describe('ALF-05 alfalfa fixes its own nitrogen', () => {
  test('fixation fraction is one and soil N draw is zero while P/K still draw', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const { field } = withAlfalfa(base, {
      gddAccrued: 400,
      gddTarget: 1000,
      stage: 'vegetative',
    });
    expect(cropNitrogenFixationFraction('alfalfa', 30)).toBe(1);
    const nScale = 30 / Math.max(1e-9, field.soil.nitrogenKgHa);
    const lowNSoil = {
      ...field.soil,
      nitrogenKgHa: 30,
      nitrateNitrogenKgHa: field.soil.nitrateNitrogenKgHa * nScale,
      ammoniumNitrogenKgHa: field.soil.ammoniumNitrogenKgHa * nScale,
    };
    const uptake = applyCropNutrientUptake(lowNSoil, field.cropStand, 50);
    expect(uptake.soilUptakeKgHa.nitrogenKgHa).toBe(0);
    expect(uptake.soilUptakeKgHa.phosphorusKgHa).toBeGreaterThan(0);
    expect(uptake.soilUptakeKgHa.potassiumKgHa).toBeGreaterThan(0);
    expect(cropNitrogenFixationFraction('alfalfa', 180)).toBe(1);
  });

  test('harvest export does not debit fixed N, and excess N cannot buy grade', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const { field } = withAlfalfa(base);
    const settlement = settleCropNutrientsAtHarvest({
      soil: field.soil,
      cropId: 'alfalfa',
      soilUptakeKgHa: { nitrogenKgHa: 0, phosphorusKgHa: 2, potassiumKgHa: 3 },
      harvestedYieldPerAcre: 6,
      yieldUnit: 't',
    });
    expect(settlement.exportedKgHa.nitrogenKgHa).toBe(0);
    expect(settlement.exportedKgHa.potassiumKgHa).toBeGreaterThan(0);
    expect(
      excessNitrogenHarvestOverlay({
        cropId: 'alfalfa',
        soilNitrogenKgHa: 900,
        soilUptakeNitrogenKgHa: 0,
      }).valueFactor,
    ).toBe(1);
  });
});

describe('ALF-06 pre-cut rain downgrades the forage grade', () => {
  test('a dry cut grades US No. 1', () => {
    const dry = alfalfaForageQuality({
      standAgeYears: 1,
      cumulativeQuality: 0.96,
      cuttingDelayDays: 0,
      rainDamagePct: 0,
    });
    expect(dry.grade).toBe('US No. 1');
  });

  test('a 30 mm rain the day before cutting lowers grade and cash', () => {
    const wet = alfalfaForageQuality({
      standAgeYears: 1,
      cumulativeQuality: 0.96,
      cuttingDelayDays: 0,
      rainDamagePct: 1,
    });
    expect(wet.qualityScore).toBeLessThan(0.85);
    expect(wet.grade).not.toBe('US No. 1');
  });

  test('harvestQualityOverlay forwards rain damage to the grade', () => {
    const { field, state } = withAlfalfa(buildStartingState(requireCatalog()));
    const overlay = harvestQualityOverlay({
      cropId: 'alfalfa',
      stand: field.cropStand,
      field,
      daysDelayed: 0,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      rainDamagePct: 1,
    });
    expect(overlay.grade).not.toBe('US No. 1');
  });
});

describe('ALF-07 crop guide publishes alfalfa-specific mechanics', () => {
  test('window, cuts, final day, null N fields and hay profile are published', () => {
    const fixture = requireCatalog();
    const result = tool('get_crop_guide').invoke(
      buildStartingState(fixture),
      { crop: 'alfalfa' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      catalog: {
        gdd: { basis: string };
        harvestMonths: number[] | null;
        nitrogenCreditLbAc: number | null;
        nitrogenReferenceLbAc: number | null;
        handlingProfile: { handling_class: string } | null;
      } | null;
      cropGuide: { finalPlantingDay: number | null } | null;
    };
    expect(data.catalog?.gdd.basis).toBe('per_cut');
    expect(data.catalog?.harvestMonths).toEqual([5, 6, 8, 9]);
    expect(data.catalog?.nitrogenCreditLbAc).toBeNull();
    expect(data.catalog?.nitrogenReferenceLbAc).toBeNull();
    expect(data.catalog?.handlingProfile?.handling_class).toBe('hay');
    expect(data.cropGuide?.finalPlantingDay).toBe(250);
  });

  test('no grain_fill or orchard no-monetization text is published', () => {
    const fixture = requireCatalog();
    const result = tool('get_crop_guide').invoke(
      buildStartingState(fixture),
      { crop: 'alfalfa' },
      { catalog: fixture },
    );
    const data = result.data as {
      bulletin: { stages: readonly string[] };
      perennial?: { noMonetizationPath?: unknown };
    };
    expect(data.bulletin.stages).toContain('bud');
    expect(data.bulletin.stages).toContain('bloom');
    expect(data.bulletin.stages).not.toContain('grain_fill');
    expect(data.perennial?.noMonetizationPath).toBeUndefined();
  });
});

describe('ALF-08 stored alfalfa ages on a forage curve', () => {
  const lotWithMoisture = (moisturePct: number, nightly = false) => ({
    id: 'L-ALF-STORED',
    productId: 'alfalfa',
    quantity: 1000,
    unit: 't',
    valueCents: 1_500_000,
    grade: 'US No. 1',
    storageQuality: {
      cropId: 'alfalfa',
      handlingClass: 'forage' as const,
      storability: 0.6,
      storageLossPct: 0,
      moisturePct,
      storageId: 'barn',
      storedYearIndex: 0,
      storedDay: 1,
      ...(nightly ? { nightlySpoilageOwned: true } : {}),
    },
  });

  test('a dry barn lot loses about the advertised monthly rate', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const aged = advanceStoredCropQuality([lotWithMoisture(14)], {
      ...state.clock,
      day: 31,
    });
    expect(aged).toHaveLength(1);
    expect(aged[0]?.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(0);
    expect(aged[0]?.storageQuality?.storageLossPct ?? 0).toBeLessThan(0.02);
  });

  test('a wet lot is not frozen and loses more than a dry lot', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const clock = { ...state.clock, day: 200 };
    const wet = advanceStoredCropQuality([lotWithMoisture(24)], clock);
    const dry = advanceStoredCropQuality([lotWithMoisture(14)], clock);
    expect(wet[0]?.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(
      dry[0]?.storageQuality?.storageLossPct ?? 0,
    );
    expect(wet[0]?.quantity ?? 0).toBeLessThan(1000);
  });

  test('night-owned bale lots are not double-shrunk', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const aged = advanceStoredCropQuality([lotWithMoisture(24, true)], {
      ...state.clock,
      day: 200,
    });
    expect(aged[0]?.quantity).toBe(1000);
    expect(aged[0]?.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(0);
  });
});

describe('ALF-09 stand age is observable', () => {
  test('a year-3 stand publishes age, factor and remaining life', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const { state } = withAlfalfa(base);
    const observed = buildObservation({
      ...state,
      clock: { ...state.clock, yearIndex: 2 },
    }).fields[0] as {
      standAgeYears?: number;
      standAgeFactor?: number;
      standLifeYears?: number | null;
    };
    expect(observed.standAgeYears).toBe(3);
    expect(observed.standAgeFactor).toBeCloseTo(0.84, 5);
    expect(observed.standLifeYears).toBe(4);
  });

  test('a fresh stand reports year one and full factor', () => {
    const fixture = requireCatalog();
    const { state } = withAlfalfa(buildStartingState(fixture));
    const observed = buildObservation(state).fields[0] as {
      standAgeYears?: number;
      standAgeFactor?: number;
    };
    expect(observed.standAgeYears).toBe(1);
    expect(observed.standAgeFactor).toBe(1);
  });
});

describe('ALF-10 the published stand-age floor is reachable', () => {
  test('a year-6 stand reaches the 0.65 floor', () => {
    expect(alfalfaStandAgeFactor(5)).toBeCloseTo(0.68, 5);
    expect(alfalfaStandAgeFactor(6)).toBe(0.65);
    expect(alfalfaStandAgeFactor(8)).toBe(0.65);
  });

  test('young stands are not prematurely floored', () => {
    expect(alfalfaStandAgeFactor(1)).toBe(1);
    expect(alfalfaStandAgeFactor(3)).toBeCloseTo(0.84, 5);
  });
});

describe('ALF-11 uncontracted alfalfa takes the feed-bid fallback', () => {
  test('no signed buyer settles at 0.8x', () => {
    expect(contractSettlementMode('alfalfa', false)).toBe('spot_fallback');
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);
    const scenario = matureAlfalfa();
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      harvestOrder(scenario.field),
      scenario.fixture.crops,
      scenario.clock,
      scenario.fixture.grainHandling,
      'seed-1',
    );
    const lot = harvested.inventory.find(
      (item) => item.id === 'L-WO-ALF-HARVEST',
    );
    const report = lot?.harvestReport as
      | { contractFactor?: number }
      | undefined;
    expect(report?.contractFactor).toBe(0.8);
  });

  test('a signed buyer keeps the full settlement band', () => {
    expect(contractSettlementMode('alfalfa', true)).toBe('contract');
  });
});

describe('ALF-12 alfalfa publishes forage stages, not a grain ladder', () => {
  test('mid-cycle GDD maps to bud then bloom', () => {
    expect(alfalfaForageStageForGdd(600, 1000)).toBe('bud');
    expect(alfalfaForageStageForGdd(800, 1000)).toBe('bloom');
    expect(alfalfaForageStageForGdd(100, 1000, true)).toBe('dormancy');
  });

  test('regrowth increments the persisted cut index', () => {
    const scenario = matureAlfalfa();
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      harvestOrder(scenario.field),
      scenario.fixture.crops,
      scenario.clock,
      scenario.fixture.grainHandling,
      'seed-1',
    );
    expect(harvested.fields[0]?.cropStand?.cutIndex).toBe(1);
  });
});

describe('ALF-13 an alfalfa specialty programme is reachable', () => {
  test('the programme publishes documents and a delivery day', () => {
    const terms = specialtyProgrammeTerms('premium_alfalfa');
    expect(terms?.documents).toContain('cleanout_log');
    expect(terms?.deliveryDay).toBe(152);
    const fixture = requireCatalog();
    const guide = tool('get_crop_guide').invoke(
      buildStartingState(fixture),
      { crop: 'alfalfa' },
      { catalog: fixture },
    );
    const data = guide.data as {
      catalog: {
        specialtyProgrammes: readonly { programmeId: string }[];
      } | null;
    };
    expect(
      data.catalog?.specialtyProgrammes.some(
        (entry) => entry.programmeId === 'premium_alfalfa',
      ),
    ).toBe(true);
  });

  test('failing the cleanout tolerance never earns the premium', () => {
    const gates = specialtyIdentityGates('premium_alfalfa', {
      programmeId: 'premium_alfalfa',
      cleanoutHoursLogged: 0,
      cleanoutHoursRequired: 1,
      offTypePct: 4,
    });
    expect(gates.allMet).toBe(false);
    expect(gates.cleanout).toBe(false);
  });
});

describe('ALF-14 the catalog reference is the payable quote', () => {
  test('catalog base price equals the market base and peaks in a cut month', () => {
    const crop = findCropDefinition(requireCatalog().crops, 'alfalfa');
    expect(crop?.base_price?.amount_cents).toBe(
      DEFAULT_PRICE_PROFILES['alfalfa']?.basePriceCents,
    );
    expect(DEFAULT_PRICE_PROFILES['alfalfa']?.basePriceCents).toBe(15_000);
    const peakDay = DEFAULT_PRICE_PROFILES['alfalfa']?.harvestPeakDay ?? 0;
    expect([5, 6, 8, 9]).toContain(Math.floor((peakDay - 1) / 30.4) + 1);
    expect(seasonalMarketFactor('alfalfa', 140)).toBeGreaterThan(
      seasonalMarketFactor('alfalfa', peakDay),
    );
  });

  test('a lower grade settles strictly below the published reference', () => {
    const priced = (grade: string) =>
      settledLotPriceCents({
        quantity: 1,
        valueCents: 15_000,
        grade,
        marketPriceCentsPerUnit: 15_000,
      }).priceCentsPerUnit;
    expect(priced('US No. 2')).toBeLessThan(priced('US No. 1'));
    expect(priced('sample')).toBeLessThan(priced('US No. 1'));
  });
});
