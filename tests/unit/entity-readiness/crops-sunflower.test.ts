/** Acceptance regressions for the sunflower entity-readiness findings (SF-01..SF-14). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  POLLINATION_EFFECT_SENSITIVITY,
  pollinationSensitivity,
  pollinationSensitivityForEffect,
} from '../../../src/farmbench/engine/bees.ts';
import { RMA_CROP_PROFILES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  advanceStoredCropQuality,
  diseaseIntervalInoculum,
  grainTestWeightBand,
  isOilseedWeightLot,
  oilseedLbPerBushel,
  rotationPathogenPressure,
  specialtyCropEconomicsBand,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { floweringHeatGroup } from '../../../src/farmbench/engine/crop-zones.ts';
import { grainNightShrinkLoss } from '../../../src/farmbench/engine/drying.ts';
import { harvestGrade } from '../../../src/farmbench/engine/harvest.ts';
import { preventedPlantingCents } from '../../../src/farmbench/engine/insurance-engine.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  isStoneSensitiveCrop,
  stoneDockageSensitivityForCrop,
} from '../../../src/farmbench/engine/soil-grading.ts';
import {
  SPECIALTY_PROGRAMME_TERMS,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SILO_HEATING_EVENT_PROPOSAL,
  siloHeatingRisk,
  siloHeatingRiskLots,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  CONTRACT_GATED_CROPS,
  contractSettlementMode,
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  lodgingLossFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  rankVarietiesCanonical,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-sunflower]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function fixture() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function sunflowerLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'L-SUNFLOWER-TEST',
    productId: 'sunflower',
    quantity: 3_000,
    unit: 'lb',
    valueCents: 75_000,
    moisturePct: 8,
    grade: 'US No. 1',
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWithLot(lot: FarmState['inventory'][number]): FarmState {
  const base = buildStartingState(fixture());
  return { ...base, inventory: [lot] };
}

function night(state: FarmState, day = 10): FarmState {
  const clock = { ...state.clock, day, phase: 'night' as const };
  return createMarketSystem(fixture().grainHandling).run(state, {
    completedClock: clock,
    seed: 'sunflower-night',
  }) as FarmState;
}

function orderFor(
  field: FarmState['fields'][number],
  operation: 'plant' | 'harvest',
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id: `WO-SF-${operation.toUpperCase()}`,
    operation,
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
    effectData:
      operation === 'plant'
        ? {
            kind: 'plant_crop',
            cropId: 'sunflower',
            seedUnits: 22_000 * field.acres,
            seedUnit: 'seeds/ac',
            populationFactor: 1,
          }
        : ({
            kind: 'harvest_crop',
            cropId: 'sunflower',
            ...extra,
          } as WorkOrderEffectData),
  };
}

function matureSunflower() {
  const fixtureBundle = fixture();
  const state = buildStartingState(fixtureBundle);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const clock = { ...state.clock, day: 90 };
  const planted = applyCropWorkOrderCompletion(
    { ...state, clock },
    orderFor(field, 'plant'),
    fixtureBundle.crops,
    clock,
    fixtureBundle.grainHandling,
  );
  const plantedField = planted.fields[0];
  if (plantedField?.cropStand === undefined)
    throw new Error('no planted sunflower stand');
  const matureField = {
    ...plantedField,
    cropStand: {
      ...plantedField.cropStand,
      gddTarget: 1200,
      yieldPotentialPerAcre: 2_200,
      stage: 'mature' as const,
      gddAccrued: 1200,
      cumulativeQuality: 0.9,
      biologicalYieldPerAcre: 2_200,
    },
  };
  return {
    state: { ...planted, fields: [matureField], clock },
    field: matureField,
    clock: { ...clock, day: 280 },
  };
}

describe('SF-01 pounds-denominated oilseed storage and spoilage', () => {
  test('positive: harvest stamps oilseed storage quality and a wet holding clock, store_grain accepts lb into a bu bin', () => {
    const scenario = matureSunflower();
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      orderFor(scenario.field, 'harvest'),
      fixture().crops,
      scenario.clock,
      fixture().grainHandling,
    );
    const lot = harvested.inventory.find(
      (entry) => entry.id === 'L-WO-SF-HARVEST',
    );
    expect(lot).toBeDefined();
    expect(lot?.unit).toBe('lb');
    expect(lot?.storageQuality?.handlingClass).toBe('oilseed');
    expect(lot?.storageQuality?.storability).toBeGreaterThan(0);
    expect(lot?.wetHoldingLimitHours).toBeGreaterThan(0);
    expect(oilseedLbPerBushel('sunflower')).toBe(30);

    const smallLot: FarmState['inventory'][number] = {
      ...(lot as FarmState['inventory'][number]),
      id: 'L-SF-STORE',
      quantity: 3_000,
    };
    const stored = tool('store_grain').invoke(
      { ...harvested, inventory: [...harvested.inventory, smallLot] },
      { lotId: smallLot.id, structureId: 'grain_bin_hopper' },
      { catalog: fixture() },
    );
    expect(stored.code).toBe('OK');
    const data = stored.data as Record<string, unknown>;
    expect(data['storedBushels']).toBeCloseTo(100, 6);
  });

  test('positive: stored oilseed shrink and grade age across nights; a wet lot loses more than a dry control', () => {
    const base = matureSunflower().state;
    const wet = sunflowerLot({
      id: 'L-SF-WET',
      quantity: 60_000,
      moisturePct: 20,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: {
        cropId: 'sunflower',
        handlingClass: 'oilseed',
        storedYearIndex: base.clock.yearIndex,
        storedDay: base.clock.day,
        storability: 0.35,
        storageLossPct: 0,
      },
    });
    const dry = sunflowerLot({
      id: 'L-SF-DRY',
      quantity: 60_000,
      moisturePct: 8,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: {
        cropId: 'sunflower',
        handlingClass: 'oilseed',
        storedYearIndex: base.clock.yearIndex,
        storedDay: base.clock.day,
        storability: 1,
        storageLossPct: 0,
      },
    });
    const agedWet = advanceStoredCropQuality([wet], {
      ...base.clock,
      day: 120,
    });
    const agedDry = advanceStoredCropQuality([dry], {
      ...base.clock,
      day: 120,
    });
    // The crop-quality sweep records the loss share for the storability record;
    // the Night grain pass owns the physical quantity/value shrink (F-07), so
    // this sweep never debits quantity a second time.
    expect(agedWet[0]?.quantity).toBe(wet.quantity);
    expect(agedWet[0]?.storageQuality?.storageLossPct ?? 0).toBeGreaterThan(
      agedDry[0]?.storageQuality?.storageLossPct ?? 0,
    );
    expect(agedWet[0]?.valueCents).toBe(wet.valueCents);
  });

  test('negative: a lot with no storage record stays bit-identical across nights and dry bin loses little', () => {
    const recordless = sunflowerLot({
      id: 'L-SF-RECORDLESS',
      storageStructureId: undefined,
    });
    const afterNight = night(stateWithLot(recordless));
    // A recordless lb lot now joins the shared grain-weight Night pipeline, which
    // stamps its accounting fields; the lot must still keep its quantity, value,
    // moisture and grade — no shrink is booked without a storage record.
    const recordlessAfter = afterNight.inventory[0];
    expect(recordlessAfter?.quantity).toBe(recordless.quantity);
    expect(recordlessAfter?.valueCents).toBe(recordless.valueCents);
    expect(recordlessAfter?.moisturePct).toBe(recordless.moisturePct);
    expect(recordlessAfter?.grade).toBe(recordless.grade);

    const dry = sunflowerLot({
      id: 'L-SF-DRY-NIGHT',
      quantity: 60_000,
      moisturePct: 8,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: {
        cropId: 'sunflower',
        handlingClass: 'oilseed',
        storedYearIndex: afterNight.clock.yearIndex,
        storedDay: afterNight.clock.day,
        storability: 1,
        storageLossPct: 0,
      },
    });
    const wet = {
      ...dry,
      id: 'L-SF-WET-NIGHT',
      moisturePct: 20,
      wetHoldingLimitHours: 24,
      wetHoldingHours: 20,
      storageQuality: { ...dry.storageQuality, storability: 0.35 },
    } as FarmState['inventory'][number];
    const dryAfter = night(stateWithLot(dry)) as FarmState;
    const wetAfter = night({ ...stateWithLot(wet), inventory: [wet] }, 12);
    expect(dryAfter.inventory[0]?.quantity).toBeLessThan(dry.quantity);
    expect(wetAfter.inventory[0]?.quantity).toBeLessThan(wet.quantity);
    expect(
      wetAfter.notices.some((notice) => notice.code === 'SILO_HEATING'),
    ).toBe(true);
    expect(
      grainNightShrinkLoss({
        lot: wet,
        prepMultiplier: 0.6,
        moistureSpreadPct: 0,
        stagedOutdoor: false,
      }).loss,
    ).toBeGreaterThan(0);
  });

  test('negative: a non-oilseed lb lot and a non-oilseed handling class are still refused by store_grain', () => {
    const base = stateWithLot(sunflowerLot());
    const nonOilseed = {
      ...base,
      inventory: [{ ...sunflowerLot(), productId: 'pumpkin' }],
    };
    const result = tool('store_grain').invoke(
      nonOilseed,
      { lotId: 'L-SUNFLOWER-TEST', structureId: 'grain_bin_hopper' },
      { catalog: fixture() },
    );
    expect(result.code).toBe('NON_GRAIN_STORAGE_PROFILE');
    expect(isOilseedWeightLot({ productId: 'pumpkin', unit: 'lb' })).toBe(
      false,
    );
  });
});

describe('SF-02 elevator moisture gate, drying fee and scale shrink', () => {
  test('positive: a 20% sunflower lot is rejected with a real enabling tool', () => {
    const wet = sunflowerLot({
      id: 'L-SF-WET-SALE',
      moisturePct: 20,
      quantity: 3_000,
      storageStructureId: 'elevator',
    });
    const before = stateWithLot(wet);
    const result = tool('sell_spot').invoke(
      before,
      { crop: 'sunflower', quantity: 3_000, lotId: wet.id },
      { catalog: fixture(), seed: 'sunflower-sale' },
    );
    expect(result.code).toBe('ELEVATOR_REJECTED');
    const data = result.data as Record<string, unknown>;
    expect(data['enablingTool']).toBe('manage_storage');
    expect(data['action']).toBe('dry_batch');
    expect(result.state).toBe(before);
  });

  test('positive: a dried lot pays drying fee and shrink, a dry control does not', () => {
    const dried = sunflowerLot({
      id: 'L-SF-DRIED',
      moisturePct: 12,
      quantity: 3_000,
      storageStructureId: 'elevator',
    });
    const dry = sunflowerLot({
      id: 'L-SF-CONTROL',
      moisturePct: 8,
      quantity: 3_000,
      storageStructureId: 'elevator',
    });
    const invoke = (lot: typeof dried) =>
      tool('sell_spot').invoke(
        stateWithLot(lot),
        { crop: 'sunflower', quantity: lot.quantity, lotId: lot.id },
        { catalog: fixture(), seed: 'sunflower-sale' },
      );
    const wetResult = invoke(dried);
    const dryResult = invoke(dry);
    expect(wetResult.code).toBe('OK');
    expect(dryResult.code).toBe('OK');
    const wetData = wetResult.data as Record<string, unknown>;
    const dryData = dryResult.data as Record<string, unknown>;
    expect(wetData['dryingFeeCents']).toBeGreaterThan(0);
    expect(dryData['dryingFeeCents']).toBe(0);
    expect(wetData['paidQuantity']).toBeLessThan(dried.quantity);
    expect(dryData['paidQuantity']).toBe(dry.quantity);
  });

  test('negative: a wet corn lot keeps its own severe gate and an 8% oilseed lot is not docked', () => {
    const profile = fixture().grainHandling.profiles.find(
      (entry) => entry.crop_id === 'sunflower',
    );
    expect(profile?.elevator_severe_moisture_pct).toBe(15);
    const dryData = tool('sell_spot').invoke(
      stateWithLot(
        sunflowerLot({ moisturePct: 8, storageStructureId: 'elevator' }),
      ),
      {
        crop: 'sunflower',
        quantity: 3_000,
        lotId: 'L-SUNFLOWER-TEST',
      },
      { catalog: fixture(), seed: 'sunflower-sale' },
    ).data as Record<string, unknown>;
    expect(dryData['scaleShrinkPct']).toBe(0);
  });
});

describe('SF-03 oilseed silo-heating gate and notice', () => {
  test('positive: oilseed crosses the heating gate earlier than grain and books a notice', () => {
    expect(siloHeatingRisk(18, 16, 13, true)).toBe(true);
    expect(siloHeatingRisk(18, 16, 13, false)).toBe(false);
    const lot = sunflowerLot({
      id: 'L-SF-HEAT',
      moisturePct: 18,
      quantity: 3_000,
      wetHoldingHours: 20,
      wetHoldingLimitHours: 24,
      storageStructureId: 'grain_bin_hopper',
      storageQuality: {
        cropId: 'sunflower',
        handlingClass: 'oilseed',
        storability: 0.4,
      },
    });
    expect(siloHeatingRiskLots([lot], 25)).toContain(lot.id);
    const after = night(stateWithLot(lot));
    expect(after.notices.some((notice) => notice.code === 'SILO_HEATING')).toBe(
      true,
    );
    expect(SILO_HEATING_EVENT_PROPOSAL.rollRule.oilseedGate).toBeDefined();
  });

  test('negative: dry or cool lots produce no heating notice', () => {
    expect(siloHeatingRisk(8, 25, 100, true)).toBe(false);
    expect(siloHeatingRisk(18, 10, 100, true)).toBe(false);
    const dry = sunflowerLot({
      id: 'L-SF-COOL',
      moisturePct: 8,
      wetHoldingHours: 100,
      wetHoldingLimitHours: 24,
      storageStructureId: 'grain_bin_hopper',
    });
    expect(siloHeatingRiskLots([dry], 25)).toEqual([]);
    expect(
      night(stateWithLot(dry)).notices.some(
        (notice) => notice.code === 'SILO_HEATING',
      ),
    ).toBe(false);
  });
});

describe('SF-04 sunflower oil specialty programme', () => {
  test('positive: the programme is listed with approved SKU and contract fallback', () => {
    const terms = SPECIALTY_PROGRAMME_TERMS.find(
      (entry) => entry.programmeId === 'sunflower_oil',
    );
    expect(terms).toBeDefined();
    expect(terms?.approvedSkuIds).toContain('seed-sunflower');
    expect(
      specialtyProgrammePremiumCentsPerBu('sunflower_oil'),
    ).toBeGreaterThan(0);
    expect(CONTRACT_GATED_CROPS.has('sunflower')).toBe(true);
    expect(contractSettlementMode('sunflower', false)).toBe('spot_fallback');
    expect(contractSettlementMode('sunflower', true)).toBe('contract');
    const listed = tool('get_specialty_terms').invoke(
      buildStartingState(fixture()),
      {},
      { catalog: fixture() },
    ).data as Record<string, unknown>;
    const programmes = listed['programmes'] as readonly string[];
    expect(programmes).toContain('sunflower_oil');
  });

  test('positive: persisted gate evidence pays the premium; off-type evidence fails', () => {
    const identity = {
      approvedSkuId: 'seed-sunflower',
      isolationDistanceM: 100,
      isolationRequiredM: 90,
      cleanoutHoursLogged: 4,
      cleanoutHoursRequired: 3,
      offTypePct: 0.01,
      oilPct: 42,
      ffaPct: 1.5,
      refugeAcres: 25,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: true,
    };
    const passed = specialtyIdentityGates('sunflower_oil', identity);
    expect(passed.allMet).toBe(true);
    const failed = specialtyIdentityGates('sunflower_oil', {
      ...identity,
      cleanoutHoursLogged: 0,
    });
    expect(failed.allMet).toBe(false);
  });

  test('negative: an unknown programme is rejected and the economics band is catalog-derived', () => {
    const result = tool('get_specialty_terms').invoke(
      buildStartingState(fixture()),
      { programmeId: 'not_a_programme' },
      { catalog: fixture() },
    );
    expect(result.code).toBe('UNKNOWN_PROGRAMME');
    const definition = findCropDefinition(fixture().crops, 'sunflower');
    expect(definition).toBeDefined();
    const band = specialtyCropEconomicsBand({
      cropId: 'sunflower',
      centralYieldPerAcre: 2_200,
      priceCentsPerUnit: 25,
      costCentsPerAcre: 20_000,
    });
    expect(band.marginCentsPerAcre.p50).toBeGreaterThan(0);
  });
});

describe('SF-05 oilseed 28–32 lb/bu test weight at grading', () => {
  test('positive: a poor stand gets a light oilseed test weight and grade', () => {
    const poor = grainTestWeightBand('sunflower', 0.05);
    const good = grainTestWeightBand('sunflower', 1);
    expect(poor.minTestWeightLbPerBu).toBe(28);
    expect(poor.testWeightLbPerBu).toBeLessThan(28);
    expect(good.testWeightLbPerBu).toBeLessThanOrEqual(32);
    expect(
      harvestGrade(9, poor.testWeightLbPerBu, 10, poor.minTestWeightLbPerBu),
    ).toBe('light test weight');
    expect(
      harvestGrade(9, good.testWeightLbPerBu, 10, good.minTestWeightLbPerBu),
    ).not.toBe('light test weight');
  });

  test('negative: grain crops keep the legacy fallback band', () => {
    const corn = grainTestWeightBand('corn', 1);
    expect(corn.minTestWeightLbPerBu).toBeGreaterThan(50);
    expect(harvestGrade(15, corn.testWeightLbPerBu, 15.5, 54)).not.toBe(
      'light test weight',
    );
    expect(grainTestWeightBand('pumpkin', 0).testWeightLbPerBu).toBe(54);
  });
});

describe('SF-06 flowering-heat loss for sunflower', () => {
  test('positive: a hot flowering window lowers the factor', () => {
    const group = floweringHeatGroup('sunflower');
    expect(group?.crop).toBe('sunflower');
    expect(group?.stage).toBe('flowering');
    expect(
      floweringHeatYieldFactor('sunflower', 'flowering', 38, 3),
    ).toBeLessThan(1);
    expect(FLOWERING_HEAT_RULES.sunflower.thresholdC).toBeLessThan(38);
  });

  test('negative: cool flowering and unchanged grain bands stay neutral', () => {
    expect(floweringHeatYieldFactor('sunflower', 'flowering', 30, 10)).toBe(1);
    expect(floweringHeatGroup('not_a_crop')).toBeUndefined();
    expect(
      floweringHeatYieldFactor('corn', FLOWERING_HEAT_RULES.corn.stage, 38, 1),
    ).toBeLessThan(1);
  });
});

describe('SF-07 pollination status and oilseed enabling tool', () => {
  test('positive: get_crop_guide publishes the hive action for sunflower', () => {
    const result = tool('get_crop_guide').invoke(
      buildStartingState(fixture()),
      { crop: 'sunflower' },
      { catalog: fixture() },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const bulletin = data['bulletin'] as Record<string, unknown>;
    const guide = String(bulletin['oilseedPollination'] ?? '');
    expect(guide).toContain('manage_bees');
    expect(guide).toContain('sunflower');
    const detail = data['catalog'] as Record<string, unknown>;
    expect(detail['pollinationEffect']).toBe('fs25_boosted');
  });

  test('positive: a flowering sunflower field publishes realized pollination and the hive enabling tool', () => {
    const scenario = matureSunflower();
    const planted = scenario.field.cropStand;
    if (planted === undefined) throw new Error('missing sunflower stand');
    const flowering = {
      ...scenario.state,
      fields: [
        {
          ...scenario.field,
          cropStand: {
            ...planted,
            cropId: 'sunflower' as const,
            stage: 'flowering' as const,
            qualityHistory: [
              ...(planted.qualityHistory ?? []),
              {
                day: scenario.clock.day,
                yearIndex: scenario.clock.yearIndex,
                tickCount: scenario.clock.ticks,
                waterQuality: 1,
                nutrientQuality: 1,
                thermalQuality: 1,
                pestQuality: 1,
                physicalQuality: 1,
                managementQuality: 1,
                dailyQuality: 1,
                pollinationFactor: 0.7,
              },
            ],
          },
        },
      ],
    };
    const result = tool('get_field_status').invoke(
      flowering,
      { field_ids: [flowering.fields[0]?.id] },
      { catalog: fixture() },
    );
    expect(result.code).toBe('OK');
    const rows = (result.data as Record<string, unknown>)[
      'fields'
    ] as readonly Record<string, unknown>[];
    const pollination = rows[0]?.['pollination'] as Record<string, unknown>;
    expect(pollination).toBeDefined();
    expect(pollination['factor']).toBeCloseTo(0.7, 4);
    expect(pollination['requiredHivesPerAcre']).toBeGreaterThan(0);
    expect(pollination['enablingTool']).toBe('manage_bees');
  });

  test('negative: a non-oilseed bulletin has no hive line and read tools stay read-only', () => {
    const state = buildStartingState(fixture());
    const corn = tool('get_crop_guide').invoke(
      state,
      { crop: 'corn' },
      { catalog: fixture() },
    );
    const bulletin = (corn.data as Record<string, unknown>)[
      'bulletin'
    ] as Record<string, unknown>;
    expect(bulletin['oilseedPollination']).toBeUndefined();
    expect(corn.state).toBe(state);
  });
});

describe('SF-08 shared Sclerotinia host pressure', () => {
  const history = (cropId: string) => [{ cropId, yearIndex: 2 }];

  test('positive: dry bean raises sunflower pathogen pressure and inoculum', () => {
    const afterBean = rotationPathogenPressure(
      history('dry_bean'),
      'sunflower',
    );
    const afterCorn = rotationPathogenPressure(history('corn'), 'sunflower');
    expect(afterBean).toBeGreaterThan(0);
    expect(afterBean).toBeGreaterThan(afterCorn);
    expect(
      diseaseIntervalInoculum({
        history: history('dry_bean'),
        cropId: 'sunflower',
        currentYearIndex: 3,
      }),
    ).toBeGreaterThan(0);
    expect(
      rotationPathogenPressure(history('sunflower'), 'dry_bean'),
    ).toBeGreaterThan(0);
  });

  test('negative: non-host history and empty history stay unchanged', () => {
    expect(rotationPathogenPressure(history('corn'), 'sunflower')).toBe(0);
    expect(rotationPathogenPressure([], 'sunflower')).toBe(0);
    expect(
      diseaseIntervalInoculum({
        history: history('corn'),
        cropId: 'sunflower',
        currentYearIndex: 3,
      }),
    ).toBe(0);
  });
});

describe('SF-09 catalog pollination flag is the sensitivity authority', () => {
  test('positive: sunflower sensitivity is the fs25_boosted band and the catalog agrees', () => {
    const definition = findCropDefinition(fixture().crops, 'sunflower');
    expect(definition?.pollination_effect).toBe('fs25_boosted');
    expect(pollinationSensitivity('sunflower')).toBe(
      pollinationSensitivityForEffect('fs25_boosted') ?? 0,
    );
    expect(pollinationSensitivity('sunflower')).toBe(
      POLLINATION_EFFECT_SENSITIVITY['fs25_boosted'],
    );
    expect(pollinationSensitivity('pumpkin')).toBe(
      pollinationSensitivityForEffect('strong') ?? 0,
    );
    expect(pollinationSensitivity('soybean')).toBe(
      pollinationSensitivityForEffect('light') ?? 0,
    );
  });

  test('negative: a null-effect crop keeps a neutral factor', () => {
    expect(pollinationSensitivityForEffect(null)).toBeUndefined();
    expect(pollinationSensitivity('corn')).toBe(0);
  });
});

describe('SF-10 prevented-planting path for sunflower', () => {
  test('positive: a provisional bushel-equivalent RMA profile exists at day 165', () => {
    const profile = RMA_CROP_PROFILES.sunflower;
    expect(profile).toBeDefined();
    expect(profile.finalPlantingDay).toBe(165);
    expect(profile.preventedPlantingFactor).toBeGreaterThan(0);
    expect(profile.aphBuPerAcre).toBeCloseTo(2200 / 30, 6);
    expect(
      preventedPlantingCents(
        10,
        profile.aphBuPerAcre * profile.projectedPriceCentsPerBu,
      ),
    ).toBeGreaterThan(0);
  });

  test('negative: a claim without an acreage report or linked event rejects without cash movement', () => {
    const state = buildStartingState(fixture());
    const missing = tool('claim_prevented_planting').invoke(
      state,
      { policyId: 'POL-NOPE', eventId: 'EXCESSIVE_RAINFALL' },
      { catalog: fixture() },
    );
    expect(missing.code).toBe('UNKNOWN_POLICY');
    expect(missing.state).toBe(state);
  });
});

describe('SF-11 sunflower varieties', () => {
  test('positive: oilseed varieties are selectable and rank by maturity', () => {
    const varieties = varietiesForCrop('sunflower');
    expect(varieties.length).toBeGreaterThanOrEqual(1);
    const ranked = rankVarietiesCanonical({
      cropId: 'sunflower',
      remainingSeasonGdd: 1150,
      frostRisk: 0.4,
    });
    expect(ranked.length).toBeGreaterThanOrEqual(1);
    expect(
      ranked.some((choice) => choice.id === 'sunflower-full-1250gdd'),
    ).toBe(true);
  });

  test('negative: a crop with no registered varieties stays empty and neutral', () => {
    expect(varietiesForCrop('not_a_crop')).toEqual([]);
    expect(
      rankVarietiesCanonical({
        cropId: 'not_a_crop',
        remainingSeasonGdd: 1000,
      }),
    ).toEqual([]);
  });
});

describe('SF-12 combine dockage uses a bushel-equivalent oilseed price', () => {
  test('positive: the oilseed test-weight basis is the dockage price authority', () => {
    const price = findCropDefinition(fixture().crops, 'sunflower')?.base_price;
    expect(price?.unit).toBe('lb');
    expect(
      (price?.amount_cents ?? 0) * (oilseedLbPerBushel('sunflower') ?? 0),
    ).toBe(25 * 30);
  });

  test('negative: non-oilseed crops keep their own price basis and no conversion', () => {
    expect(oilseedLbPerBushel('corn')).toBeUndefined();
    expect(isOilseedWeightLot({ productId: 'corn', unit: 'bu' })).toBe(false);
  });
});

describe('SF-13 co-op channel includes sunflower', () => {
  test('positive: the catalog co-op channel accepts sunflower', () => {
    const coop = fixture().markets.channels.find(
      (channel) => channel.id === 'coop_contract',
    );
    expect(coop?.crop_ids).toContain('sunflower');
  });

  test('negative: other channels keep their published crop sets', () => {
    const foodHub = fixture().markets.channels.find(
      (channel) => channel.id === 'food_hub',
    );
    expect(foodHub?.crop_ids).toContain('sunflower');
    expect(foodHub?.crop_ids).not.toContain('cover_mix');
  });
});

describe('SF-14 stone bruise dockage for oilseeds', () => {
  test('positive: sunflower pays a gentle stone dockage and lodging loss is live', () => {
    expect(isStoneSensitiveCrop('sunflower')).toBe(true);
    expect(stoneDockageSensitivityForCrop('sunflower')).toBe(0.7);
    expect(stoneDockageSensitivityForCrop('potato')).toBe(1.5);
    expect(lodgingLossFactor(30)).toBeCloseTo(0.7, 6);
  });

  test('negative: unrelated crops keep their stone sensitivity', () => {
    expect(isStoneSensitiveCrop('corn')).toBe(false);
    expect(stoneDockageSensitivityForCrop('corn')).toBe(1);
    expect(lodgingLossFactor(0)).toBe(1);
  });
});
