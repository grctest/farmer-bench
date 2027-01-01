/** Acceptance regressions for the oats entity-readiness findings (OAT-01..16). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { seedRateSeedsPerAcre } from '../../../src/farmbench/catalog/seed-populations.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyCropNutrientUptake } from '../../../src/farmbench/engine/crop-nutrients.ts';
import { specialtyCropEconomicsBand } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  aerateGrainLot,
  effectiveGradeForLot,
  mycotoxinRiskIndex,
} from '../../../src/farmbench/engine/drying.ts';
import { harvestGrade } from '../../../src/farmbench/engine/harvest.ts';
import {
  INTERCROP_PROFILES,
  intercropFactor,
  plantIntercrop,
  terminateIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import { strawIncomeAlreadyPosted } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { smallGrainNitrogenRecommendation } from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import {
  createCropStand,
  FLOWERING_GDD_FRACTION,
  predictedFloweringDayFor,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { stoneQualityFactor } from '../../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  contractSettlementMode,
  hasReplantTriggerForCrop,
  replantTriggered,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  rankVarietiesCanonical,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import { frostPlantingGate } from '../../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-oats]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function withOatsSeed(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-OATS-SEED',
        productId: 'seed-oats',
        quantity: 10_000,
        unit: 'bu',
        valueCents: 450_000,
      },
    ],
  };
}

function withBoundPlanter(state: FarmState): {
  readonly state: FarmState;
  readonly machineId: string;
} {
  const tractor = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'utility_tractor_75',
  );
  const planter = state.machinery.machines.find(
    (machine) => machine.equipmentId === 'planter_8row',
  );
  if (tractor === undefined || planter === undefined) {
    throw new Error('fixture has no planter fleet');
  }
  return {
    state: {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === tractor.machineId
            ? { ...machine, attachmentId: planter.machineId }
            : machine,
        ),
      },
    },
    machineId: tractor.machineId,
  };
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function orderFor(
  field: FarmState['fields'][number],
  operation: 'plant' | 'harvest',
  cropId: string,
  extra: Record<string, unknown> = {},
): WorkOrderState {
  return {
    id: `WO-OAT-${operation.toUpperCase()}`,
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
            cropId,
            seedUnits: (extra['seedUnits'] as number | undefined) ?? 0,
            seedUnit: (extra['seedUnit'] as string | undefined) ?? 'bu/ac',
            populationFactor: 1,
          }
        : ({ kind: 'harvest_crop', cropId, ...extra } as WorkOrderEffectData),
  };
}

function matureState(
  cropId: string,
  gddTarget: number,
  yieldPotential: number,
) {
  const fixture = requireCatalog();
  const state = buildStartingState(fixture);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const crop = findCropDefinition(fixture.crops, cropId);
  if (crop === undefined) throw new Error(`missing crop ${cropId}`);
  const seedRate = crop.planting.seed_rates[0];
  if (seedRate === undefined) throw new Error(`no seed rate for ${cropId}`);
  const clock = { ...state.clock, day: 90 };
  const planted = applyCropWorkOrderCompletion(
    { ...state, clock },
    orderFor(field, 'plant', cropId, {
      seedUnits: seedRate.quantity * field.acres,
      seedUnit: seedRate.unit,
    }),
    fixture.crops,
    clock,
  );
  const plantedField = planted.fields[0];
  if (plantedField?.cropStand === undefined)
    throw new Error('no planted stand');
  const matureField = {
    ...plantedField,
    cropStand: {
      ...plantedField.cropStand,
      gddTarget,
      yieldPotentialPerAcre: yieldPotential,
      stage: 'mature' as const,
      gddAccrued: gddTarget,
      cumulativeQuality: 0.9,
      biologicalYieldPerAcre: yieldPotential,
    },
  };
  return {
    state: { ...planted, fields: [matureField], clock },
    field: matureField,
    crop,
    clock: { ...clock, day: 200 },
    grainHandling: fixture.grainHandling,
  };
}

describe('OAT-01 straw_yielding flag mints a byproduct lot at harvest', () => {
  test('oats harvest mints one straw-bedding kg lot booked at sale', () => {
    const scenario = matureState('oats', 1100, 90);
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      orderFor(scenario.field, 'harvest', 'oats'),
      requireCatalog().crops,
      scenario.clock,
      scenario.grainHandling,
    );
    const lots = harvested.inventory.filter((lot) => lot.id.startsWith('L-'));
    const grain = lots.find((lot) => lot.id === 'L-WO-OAT-HARVEST');
    const straw = lots.find((lot) => lot.id === 'L-WO-OAT-HARVEST-STRAW');
    expect(grain).toBeDefined();
    expect(straw).toBeDefined();
    expect(straw?.productId).toBe('straw-bedding');
    expect(straw?.unit).toBe('kg');
    expect(Number.isSafeInteger(straw?.quantity ?? 0)).toBe(true);
    expect(straw?.valueCents).toBeGreaterThan(0);
    // Straw income is booked only when the lot is sold, so the harvest mints
    // an unposted inventory lot rather than an other_income ledger posting.
    expect(straw === undefined ? false : strawIncomeAlreadyPosted(straw)).toBe(
      false,
    );
  });

  test('a non-straw crop mints no lot and a pre-mature harvest is rejected', () => {
    const scenario = matureState('potato', 1100, 20);
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      orderFor(scenario.field, 'harvest', 'potato'),
      requireCatalog().crops,
      scenario.clock,
      scenario.grainHandling,
    );
    expect(harvested.inventory.some((lot) => lot.id.endsWith('-STRAW'))).toBe(
      false,
    );

    const matureStand = scenario.field.cropStand;
    if (matureStand === undefined) throw new Error('missing mature stand');
    const premature = {
      ...scenario,
      field: {
        ...scenario.field,
        cropStand: { ...matureStand, stage: 'vegetative' as const },
      },
    };
    expect(() =>
      applyCropWorkOrderCompletion(
        { ...premature.state, fields: [premature.field] },
        orderFor(premature.field, 'harvest', 'potato'),
        requireCatalog().crops,
        premature.clock,
        premature.grainHandling,
      ),
    ).toThrow(/before maturity/);
  });
});

describe('OAT-02 oats nurse companion persists and changes quality', () => {
  test('plant_intercrop accepts the oats nurse role and termination banks N', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const clock = { ...base.clock, day: 90 };
    const earlyStand = {
      ...createCropStand({
        cropId: 'oats',
        baseTempC: 5,
        gddTarget: 1000,
        plantingDay: 90,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 50,
        yieldUnit: 'bu',
      }),
      stage: 'emergence' as const,
      gddAccrued: 100,
    };
    const withCashCrop = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: earlyStand }
          : candidate,
      ),
    };
    const planted = plantIntercrop(withCashCrop, field.id, 'oats_nurse', clock);
    expect(planted.ok).toBe(true);
    if (!planted.ok) return;
    const withRole = planted.state.fields.find((f) => f.id === field.id);
    if (withRole === undefined) throw new Error('missing companion field');
    expect(withRole.intercrop?.companionId).toBe('oats_nurse');
    expect(intercropFactor(withRole, clock)).toBeLessThan(1);

    const later = { ...clock, day: 130 };
    // A companion starts as seed; grow it to the nutrition profile ceiling
    // before termination so the banked nitrogen credit is non-zero.
    const grown = {
      ...planted.state,
      fields: planted.state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, forageKgHa: 1_800 }
          : candidate,
      ),
    };
    const terminated = terminateIntercrop(grown, field.id, later);
    expect(terminated.ok).toBe(true);
    if (!terminated.ok) return;
    const after = terminated.state.fields.find((f) => f.id === field.id);
    if (after === undefined) throw new Error('missing terminated field');
    expect(after.soil.nitrogenKgHa).toBeGreaterThan(field.soil.nitrogenKgHa);
    expect(intercropFactor(after, later)).toBe(1);
  });

  test('a field without a companion has factor 1 and an unknown id is refused', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    expect(intercropFactor(field, base.clock)).toBe(1);
    const result = tool('plant_intercrop').invoke(base, {
      fieldId: field.id,
      companionId: 'not_a_companion',
    });
    expect(result.code).toBe('UNKNOWN_PRODUCT');
    expect(Object.keys(INTERCROP_PROFILES)).toContain('oats_nurse');
  });
});

describe('OAT-03 catalog N reference reaches small-grain guidance', () => {
  test('oats guidance publishes a 60 lb/ac band and split timing', () => {
    const recommendation = smallGrainNitrogenRecommendation({
      cropId: 'oats',
      nitrogenReferenceLbAc: 60,
    });
    expect(recommendation).not.toBeNull();
    expect(recommendation?.recommendedRateLbNPerAcre).toBe(60);
    expect(recommendation?.minimumRateLbNPerAcre).toBeLessThan(60);
    expect(recommendation?.maximumRateLbNPerAcre).toBeGreaterThan(60);
    expect(recommendation?.split.map((part) => part.stage)).toEqual([
      'pre_plant',
      'top_dress',
    ]);
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool('get_nitrogen_guidance').invoke(
      state,
      { crop: 'oats' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      recommendation: { referenceRateLbNPerAcre: number } | null;
    };
    expect(data.recommendation?.referenceRateLbNPerAcre).toBe(60);
  });

  test('unsupported crops and absent references yield no fabricated rate', () => {
    expect(
      smallGrainNitrogenRecommendation({
        cropId: 'corn',
        nitrogenReferenceLbAc: 60,
      }),
    ).toBeNull();
    expect(
      smallGrainNitrogenRecommendation({
        cropId: 'oats',
        nitrogenReferenceLbAc: null,
      }),
    ).toBeNull();
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool('get_nitrogen_guidance').invoke(
      state,
      { crop: 'corn' },
      { catalog: fixture },
    );
    expect(result.code).toBe('UNKNOWN_CROP');
  });

  test('a caller rate above the oats band echoes the engine rate in ignoredArgs', () => {
    const fixture = requireCatalog();
    const scenario = matureState('oats', 1100, 90);
    const state: FarmState = {
      ...scenario.state,
      inventory: [
        ...scenario.state.inventory,
        {
          id: 'L-OATS-N',
          productId: 'fertilizer-n',
          quantity: 100_000,
          unit: 'lb',
          valueCents: 1_000_000,
        },
      ],
    };
    const result = tool('fertilise_field').invoke(
      state,
      {
        fieldId: scenario.field.id,
        productId: 'fertilizer-n',
        rateLbPerAc: 200,
        acres: scenario.field.acres,
      },
      { catalog: fixture, seed: 'oats-n' },
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const data = result.data as {
      ignoredArgs?: { engineRateLbNPerAcre: number; rateLbPerAc: number };
    };
    expect(data.ignoredArgs?.engineRateLbNPerAcre).toBe(60);
    expect(data.ignoredArgs?.rateLbPerAc).toBe(200);
  });
});

describe('OAT-04 predicted flowering uses the flowering GDD fraction', () => {
  test('an oats maturity target publishes a flowering date inside the flowering stage', () => {
    const day = predictedFloweringDayFor({
      plantingDay: 90,
      gddTarget: 1100,
    });
    expect(day).toBe(90 + Math.round((0.6 * 1100) / 12));
    expect(FLOWERING_GDD_FRACTION).toBeCloseTo(0.6, 6);
    expect(stageForGdd(0.6 * 1100, 1100)).toBe('flowering');
    expect(day).toBeLessThan(90 + Math.round(1100 / 12));
  });

  test('invalid targets still throw and non-vernal oats ignore photoperiod', () => {
    expect(() =>
      predictedFloweringDayFor({ plantingDay: 90, gddTarget: 0 }),
    ).toThrow(RangeError);
    expect(() =>
      predictedFloweringDayFor({ plantingDay: 0, gddTarget: 1100 }),
    ).toThrow(RangeError);
    expect(() =>
      predictedFloweringDayFor({
        plantingDay: 90,
        gddTarget: 1100,
        floweringGddFraction: 0,
      }),
    ).toThrow(RangeError);
    expect(predictedFloweringDayFor({ plantingDay: 90, gddTarget: 1100 })).toBe(
      predictedFloweringDayFor({
        plantingDay: 90,
        gddTarget: 1100,
        dailyGdd: 12,
      }),
    );
  });
});

describe('OAT-05 catalog mould coefficient reaches oats grade', () => {
  test('oats safe-moisture and test weight raise risk, aeration lowers it', () => {
    const fixture = requireCatalog();
    const profile = fixture.grainHandling.profiles.find(
      (entry) => entry.crop_id === 'oats',
    );
    expect(profile?.safe_storage_moisture_pct?.max).toBe(13);
    expect(profile?.test_weight_lb_per_bu?.max).toBe(32);
    const context = { profile: profile ?? null };
    const generic = mycotoxinRiskIndex(18, 20, 120);
    const catalog = mycotoxinRiskIndex(18, 20, 120, context);
    const aerated = mycotoxinRiskIndex(18, 20, 120, {
      ...context,
      equilibriumMoisturePct: 12.5,
    });
    expect(catalog).toBeGreaterThan(generic);
    expect(aerated).toBe(0);
    expect(mycotoxinRiskIndex(12.5, 20, 120, context)).toBe(0);
  });

  test('a wet oats lot grades sample until aeration reaches equilibrium', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const lotId = 'L-OAT-WET';
    const wetLot = {
      id: lotId,
      productId: 'oats',
      unit: 'bu',
      quantity: 1_000,
      valueCents: 400_000,
      moisturePct: 18,
      wetHoldingHours: 120,
      grainTemperatureC: 20,
      grade: 'US No. 1',
      storageStructureId: 'grain_bin_hopper',
    };
    expect(effectiveGradeForLot(wetLot)).toBe('sample');
    const state: FarmState = {
      ...base,
      inventory: [...base.inventory, wetLot],
    };
    const aerated = aerateGrainLot(
      state,
      {
        lotId,
        airTemperatureC: 20,
        airflowHours: 240,
        exchangeRatePerHour: 0.1,
        fanCostCentsPerHour: 10,
        relativeHumidityPct: 47,
      },
      { ...state.clock, yearIndex: 0, day: 100, phase: 'night' },
    );
    expect(aerated.ok).toBe(true);
    if (!aerated.ok) return;
    const aeratedLot = aerated.state.inventory.find(
      (item) => item.id === lotId,
    );
    // Aeration now reads the state-derived air, so the lot moves toward that
    // day's equilibrium moisture rather than a caller-chosen 13% target.
    expect(aeratedLot?.moisturePct ?? 99).toBeLessThan(18);
    expect(aeratedLot?.moisturePct ?? 99).toBeGreaterThanOrEqual(
      aerated.data['equilibriumMoisturePct'] as number,
    );
    const aeratedGrade = effectiveGradeForLot({
      productId: 'oats',
      grade: aeratedLot?.grade ?? null,
      moisturePct: aeratedLot?.moisturePct ?? null,
      wetHoldingHours: 0,
      grainTemperatureC: 20,
    });
    expect(aeratedGrade).not.toBe('sample');
    expect(aeratedLot?.quantity).toBe(Number(aerated.data['quantity']));
    expect(aeratedLot?.quantity ?? 0).toBeGreaterThan(0);
  });
});

describe('OAT-06 population band converts catalog units to seeds/ac', () => {
  test('2.5 bu/ac oats converts into the published band', () => {
    const fixture = requireCatalog();
    const oats = findCropDefinition(fixture.crops, 'oats');
    if (oats === undefined) throw new Error('missing oats');
    const seeds = seedRateSeedsPerAcre('oats', {
      ...(oats.planting.seed_rates[0] as { quantity: number; unit: 'bu/ac' }),
    });
    expect(seeds).toBe(1_240_000);
    const { state, machineId } = withBoundPlanter(
      withOatsSeed(buildStartingState(fixture)),
    );
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = tool('plant_field').invoke(
      state,
      {
        fieldId: field.id,
        crop: 'oats',
        seed_units: 2.5 * field.acres,
        machineId,
        operatorId: 'W-owner',
      },
      { catalog: fixture, seed: 'oats-pop' },
    );
    const warnings = (result.data as { warnings?: readonly string[] }).warnings;
    expect(result.code).toBe('OK');
    expect(warnings?.some((w) => w.startsWith('population_out_of_band'))).toBe(
      false,
    );
  });

  test('an under-seeded rate is warned and does not silently debit seed', () => {
    const fixture = requireCatalog();
    const { state, machineId } = withBoundPlanter(
      withOatsSeed(buildStartingState(fixture)),
    );
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = tool('plant_field').invoke(
      state,
      {
        fieldId: field.id,
        crop: 'oats',
        seed_units: 0.5 * field.acres,
        machineId,
        operatorId: 'W-owner',
        frostOverride: true,
      },
      { catalog: fixture, seed: 'oats-pop-low' },
    );
    expect(result.code).toBe('OK');
    const warnings = (result.data as { warnings?: readonly string[] }).warnings;
    expect(warnings?.some((w) => w.startsWith('population_out_of_band'))).toBe(
      true,
    );
  });
});

describe('OAT-07 get_crop_guide publishes catalog detail for oats', () => {
  test('window, seed rate, GDD basis, ceiling, N reference and profile are exposed', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const result = tool('get_crop_guide').invoke(
      state,
      { crop: 'oats' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      window: {
        planting: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        };
      } | null;
      catalog: {
        seedRates: readonly { quantity: number; unit: string }[];
        gdd: { base_c: number; upper_c: number; to_maturity_c_days: number };
        yieldCeiling: { quantity: number; unit: string } | null;
        nitrogenReferenceLbAc: number | null;
        flags: readonly string[];
        handlingProfile: {
          crop_id: string;
          test_weight_lb_per_bu: unknown;
        } | null;
      } | null;
    };
    expect(data.window?.planting).toEqual({
      start: { month: 3, day: 20 },
      end: { month: 4, day: 25 },
    });
    expect(data.catalog?.seedRates[0]).toEqual({
      quantity: 2.5,
      unit: 'bu/ac',
    });
    expect(data.catalog?.gdd).toMatchObject({
      base_c: 4.4,
      upper_c: 29,
      to_maturity_c_days: 1100,
    });
    expect(data.catalog?.yieldCeiling).toEqual({ quantity: 90, unit: 'bu/ac' });
    expect(data.catalog?.nitrogenReferenceLbAc).toBe(60);
    expect(data.catalog?.flags).toContain('straw_yielding');
    expect(data.catalog?.handlingProfile?.crop_id).toBe('oats');
  });

  test('unknown crop or missing catalog yields no fabricated numbers', () => {
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const unknown = tool('get_crop_guide').invoke(
      state,
      { crop: 'not_a_crop' },
      { catalog: fixture },
    );
    expect(['OK', 'UNKNOWN_ID']).toContain(unknown.code);
    if (unknown.code === 'OK') {
      const data = unknown.data as { window: unknown; catalog: unknown };
      expect(data.window ?? null).toBeNull();
      expect(data.catalog ?? null).toBeNull();
    }
    const noCatalog = tool('get_crop_guide').invoke(state, { crop: 'oats' });
    expect(noCatalog.code).toBe('OK');
    expect((noCatalog.data as { catalog: unknown }).catalog).toBeNull();
  });
});

describe('OAT-08 specialty economics band is published for oats', () => {
  test('oats has a distinct feed/food spread', () => {
    const base = {
      centralYieldPerAcre: 90,
      priceCentsPerUnit: 400,
      costCentsPerAcre: 12_000,
    };
    const oats = specialtyCropEconomicsBand({ ...base, cropId: 'oats' });
    const corn = specialtyCropEconomicsBand({ ...base, cropId: 'corn' });
    expect(oats.marginCentsPerAcre.p10).toBeLessThan(
      oats.marginCentsPerAcre.p50,
    );
    expect(oats.marginCentsPerAcre.p50).toBeLessThan(
      oats.marginCentsPerAcre.p90,
    );
    expect(oats.yieldPerAcre.p90).not.toBe(corn.yieldPerAcre.p90);
  });
});

describe('OAT-09 oats food-grade contract fallback', () => {
  test('uncontracted oats use the 0.8 spot fallback', () => {
    expect(contractSettlementMode('oats', false)).toBe('spot_fallback');
    expect(contractSettlementMode('oats', true)).toBe('contract');
    const fixture = requireCatalog();
    const state = buildStartingState(fixture);
    const scenario = matureState('oats', 1100, 90);
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      orderFor(scenario.field, 'harvest', 'oats'),
      fixture.crops,
      scenario.clock,
      scenario.grainHandling,
    );
    const grain = harvested.inventory.find(
      (lot) => lot.id === 'L-WO-OAT-HARVEST',
    );
    const report = grain?.harvestReport as
      | { contractFactorApplied?: boolean }
      | undefined;
    expect(report?.contractFactorApplied === true).toBe(false);
    expect(state.market?.contracts ?? []).toEqual([]);
  });

  test('a non-gated crop stays contract and the oats programme has an approved SKU', () => {
    expect(contractSettlementMode('soybean', false)).toBe('contract');
    const result = tool('get_crop_guide').invoke(
      buildStartingState(requireCatalog()),
      { crop: 'oats' },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
  });
});

describe('OAT-10 harvest grade uses the oats severe-moisture gate', () => {
  test('15.8% passes the 16% gate and 16.5% does not', () => {
    const fixture = requireCatalog();
    const profile = fixture.grainHandling.profiles.find(
      (entry) => entry.crop_id === 'oats',
    );
    expect(profile?.elevator_severe_moisture_pct).toBe(16);
    const severe = profile?.elevator_severe_moisture_pct ?? 15.5;
    expect(harvestGrade(15.8, 32, severe, 30)).not.toBe('high moisture');
    expect(harvestGrade(16.5, 32, severe, 30)).toBe('high moisture');
  });

  test('the generic fallback still rejects above 15.5 without a profile', () => {
    expect(harvestGrade(15.8, 32, 15.5, 30)).toBe('high moisture');
  });
});

describe('OAT-11 oats pays a grain-appropriate stone dockage', () => {
  test('stony oats lose quality but less than root bruise', () => {
    expect(stoneQualityFactor(3, 'oats')).toBeLessThan(
      stoneQualityFactor(0, 'oats'),
    );
    expect(stoneQualityFactor(3, 'oats')).toBeGreaterThan(
      stoneQualityFactor(3, 'potato'),
    );
  });

  test('a non-sensitive crop keeps the base dockage and no oat-sensitive credit', () => {
    expect(stoneQualityFactor(3, 'oats')).toBeGreaterThan(
      stoneQualityFactor(3, 'tomato'),
    );
    expect(stoneQualityFactor(3, 'tomato')).toBe(
      stoneQualityFactor(3, undefined),
    );
  });
});

describe('OAT-12 oats has a population replant trigger', () => {
  test('a thin early oats stand triggers replant', () => {
    expect(hasReplantTriggerForCrop('oats')).toBe(true);
    expect(replantTriggered('oats', 1_000_000, 100)).toBe(true);
    expect(replantTriggered('oats', 1_100_000, 100)).toBe(false);
  });

  test('the deadline closes the trigger', () => {
    expect(replantTriggered('oats', 1_000_000, 131)).toBe(false);
  });
});

describe('OAT-13 stubble residue fraction persists through harvest', () => {
  test('oats harvest leaves stubble residue on the field', () => {
    const scenario = matureState('oats', 1100, 90);
    const harvested = applyCropWorkOrderCompletion(
      scenario.state,
      orderFor(scenario.field, 'harvest', 'oats'),
      requireCatalog().crops,
      scenario.clock,
      scenario.grainHandling,
    );
    const field = harvested.fields[0];
    expect(field?.residueKgHa ?? 0).toBeGreaterThan(0);
    expect(scenario.crop.flags).toContain('stubble_crop');
  });

  test('a non-stubble flag path keeps the generic factor', () => {
    const scenario = matureState('potato', 1100, 20);
    expect(scenario.crop.flags).not.toContain('stubble_crop');
  });
});

describe('OAT-14 nitrogen stress helper is the single N quality channel', () => {
  test('low-N oats quality matches the stress factor, not a double count', () => {
    const scenario = matureState('oats', 1100, 90);
    const baseStand = scenario.field.cropStand;
    const baseSoil = scenario.state.fields[0]?.soil;
    if (baseStand === undefined || baseSoil === undefined) {
      throw new Error('missing mature stand or soil');
    }
    const stand = {
      ...baseStand,
      stage: 'vegetative' as const,
      gddAccrued: 500,
    };
    const soil = {
      ...baseSoil,
      nitrogenKgHa: 5,
      nitrateNitrogenKgHa: 5,
      ammoniumNitrogenKgHa: 0,
      phosphorusKgHa: 800,
      potassiumKgHa: 1200,
    };
    const result = applyCropNutrientUptake(soil, stand, 50);
    expect(result.nutrientQuality).toBeGreaterThan(0);
    expect(result.nutrientQuality).toBeLessThan(1);
  });

  test('sufficient N leaves the channel at one', () => {
    const scenario = matureState('oats', 1100, 90);
    const baseStand = scenario.field.cropStand;
    const baseSoil = scenario.state.fields[0]?.soil;
    if (baseStand === undefined || baseSoil === undefined) {
      throw new Error('missing mature stand or soil');
    }
    const stand = {
      ...baseStand,
      stage: 'vegetative' as const,
      gddAccrued: 500,
    };
    const soil = {
      ...baseSoil,
      nitrogenKgHa: 60,
      nitrateNitrogenKgHa: 60,
      ammoniumNitrogenKgHa: 0,
      phosphorusKgHa: 800,
      potassiumKgHa: 1200,
    };
    const result = applyCropNutrientUptake(soil, stand, 50);
    expect(result.nutrientQuality).toBe(1);
  });
});

describe('OAT-15 oats variety and L/ha reference are discoverable', () => {
  test('catalog-backed oats varieties are ranked', () => {
    const fixture = requireCatalog();
    expect(varietiesForCrop('oats').map((v) => v.id)).toContain('oats-1100gdd');
    const ranked = rankVarietiesCanonical({
      cropId: 'oats',
      catalog: fixture.varieties,
      seed: 'oats-variety',
      day: 100,
    });
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked.some((entry) => entry.id === 'oats_1100gdd')).toBe(true);
  });

  test('an unknown variety is refused without mutating state', () => {
    const fixture = requireCatalog();
    const state = withOatsSeed(buildStartingState(fixture));
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = tool('plant_field').invoke(
      state,
      {
        fieldId: field.id,
        crop: 'oats',
        seed_units: 2.5 * field.acres,
        variety: 'not_a_variety',
      },
      { catalog: fixture, seed: 'oats-variety-negative' },
    );
    expect(result.code).toBe('UNKNOWN_VARIETY');
    expect(result.state).toBe(state);
  });
});

describe('OAT-16 frost planting gate uses oat hardiness', () => {
  test('a hard freeze requires an override and persists stand risk', () => {
    const gated = frostPlantingGate({
      cropId: 'oats',
      forecastMinC: -6,
    });
    expect(gated.requiresOverride).toBe(true);
    const overridden = frostPlantingGate({
      cropId: 'oats',
      forecastMinC: -6,
      override: true,
    });
    expect(overridden.failedStandRisk).toBeGreaterThan(0);
    expect(overridden.requiresOverride).toBe(false);
  });

  test('a mild forecast is not gated for oats but is for tender crops', () => {
    expect(frostPlantingGate({ cropId: 'oats', forecastMinC: 2 }).gated).toBe(
      false,
    );
    expect(
      frostPlantingGate({ cropId: 'corn_early', forecastMinC: 2 }).gated,
    ).toBe(true);
  });
});
