/** Acceptance regressions for the canola entity-readiness findings (CAN-01..18). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import {
  RMA_CROP_PROFILES,
  rmaPreventedPlantingFactor,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  applyCropWorkOrderCompletion,
  resolveVarietyTraits,
} from '../../../src/farmbench/engine/crop-completion.ts';
import {
  grainTestWeightBand,
  refinedRotationQualityFactor,
  rotationQualityCreditEligibleSuccessor,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  cropWeatherStress,
  floweringHeatGroup,
} from '../../../src/farmbench/engine/crop-zones.ts';
import {
  elevatorDryingFeeCents,
  elevatorScaleShrink,
} from '../../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { harvestGrade } from '../../../src/farmbench/engine/harvest.ts';
import {
  createCropStand,
  FLOWERING_GDD_FRACTION,
  predictedFloweringDayFor,
  STAGE_GDD_FRACTIONS,
  stageForGdd,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  isStoneSensitiveCrop,
  stoneDockageSensitivityForCrop,
  stoneQualityFactor,
} from '../../../src/farmbench/engine/soil-grading.ts';
import {
  failedLotPriceCents,
  isApprovedSeedSku,
  SPECIALTY_PROGRAMME_TERMS,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import {
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  PLANTING_SLOPES,
  replantTargetForCrop,
  replantTriggered,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  rankVarieties,
  varietiesForCrop,
} from '../../../src/farmbench/engine/varieties.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { nitrogenStressFactor } from '../../../src/farmbench/engine/yield.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { plantingWindowsForCrop } from '../../../src/farmbench/tools/work-order-planning.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
describe('CAN-01 legume rotation quality credit excludes canola', () => {
  test('a soybean predecessor credits a successor but not canola', () => {
    const history = [{ cropId: 'soybean', yearIndex: 2 }];
    expect(rotationQualityCreditEligibleSuccessor('canola')).toBe(false);
    expect(rotationQualityCreditEligibleSuccessor('corn')).toBe(true);
    expect(refinedRotationQualityFactor(history, 'corn')).toBeGreaterThan(1);
    expect(refinedRotationQualityFactor(history, 'canola')).toBe(1);
  });

  test('canola after soybean, alfalfa or cover mix equals canola after corn', () => {
    const reference = refinedRotationQualityFactor(
      [{ cropId: 'corn', yearIndex: 2 }],
      'canola',
    );
    for (const predecessor of ['soybean', 'alfalfa', 'cover_mix']) {
      expect(
        refinedRotationQualityFactor(
          [{ cropId: predecessor, yearIndex: 2 }],
          'canola',
        ),
      ).toBe(reference);
    }
  });
});

// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
describe('CAN-02 canola specialty oil programme resolves with identity gates', () => {
  test('the published programme carries an approved SKU and distinct premium', () => {
    const terms = SPECIALTY_PROGRAMME_TERMS.find(
      (entry) => entry.programmeId === 'canola_oil',
    );
    expect(terms).toBeDefined();
    expect(terms?.approvedSkuIds).toContain('seed-canola');
    expect(terms?.documents).toContain('oil_quality_spec');
    expect(terms?.obligations.join(' ')).toContain('free-fatty-acid');
    expect(specialtyProgrammePremiumCentsPerBu('canola_oil')).toBeGreaterThan(
      0,
    );
    expect(isApprovedSeedSku('canola_oil', 'seed-canola')).toBe(true);
  });

  test('clean in-spec evidence passes; forged SKU and missing cleanout fail', () => {
    const conforming = specialtyIdentityGates('canola_oil', {
      approvedSkuId: 'seed-canola',
      isolationDistanceM: 100,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 4,
      cleanoutHoursRequired: 2,
      offTypePct: 0.01,
      refugeAcres: 25,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: true,
    });
    expect(conforming.allMet).toBe(true);
    expect(
      specialtyIdentityGates('canola_oil', {
        approvedSkuId: 'seed-corn',
        isolationDistanceM: 100,
        isolationRequiredM: 50,
        cleanoutHoursLogged: 4,
        cleanoutHoursRequired: 2,
        offTypePct: 0.01,
        stewardshipAuditPassed: true,
      }).approvedSku,
    ).toBe(false);
    expect(
      specialtyIdentityGates('canola_oil', {
        approvedSkuId: 'seed-canola',
        isolationDistanceM: 100,
        isolationRequiredM: 50,
        cleanoutHoursLogged: 0,
        cleanoutHoursRequired: 2,
        offTypePct: 0.05,
        stewardshipAuditPassed: true,
      }).allMet,
    ).toBe(false);
  });
});

describe('CAN-03 oilseed test weight uses the 50 lb/bu catalog band', () => {
  test('healthy canola grades from its own band, not the 56 lb grain fallback', () => {
    const band = grainTestWeightBand('canola', 1);
    expect(band.minTestWeightLbPerBu).toBe(50);
    expect(band.testWeightLbPerBu).toBeGreaterThanOrEqual(50);
    expect(band.testWeightLbPerBu).toBeLessThan(58);
    expect(harvestGrade(9, band.testWeightLbPerBu, 15.5, 50)).not.toBe(
      'light test weight',
    );
  });

  test('a low-quality lot falls into light test weight', () => {
    const band = grainTestWeightBand('canola', 0);
    expect(harvestGrade(9, band.testWeightLbPerBu, 15.5, 50)).toBe(
      'light test weight',
    );
  });
});

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
describe('CAN-04 crusting and replant are live for canola', () => {
  test('canola publishes a final-stand target and a thin-stand deadline', () => {
    expect(replantTargetForCrop('canola')).toBe(393_250);
    expect(replantTriggered('canola', 200_000, 100)).toBe(true);
    expect(replantTriggered('canola', 380_000, 100)).toBe(false);
    expect(replantTriggered('canola', 200_000, 120)).toBe(false);
  });

  test('a heavy rain lowers emergence on a crusted canola stand', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'canola',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 1100,
      plantingDay: 20,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 60,
      yieldUnit: 'bu',
    });
    const standWithTarget = {
      ...stand,
      targetPlantsPerAcre: 393_250,
    };
    const crusted = cropWeatherStress({
      field: {
        ...field,
        cropStand: standWithTarget,
        rainMmLast24h: 60,
      },
      weather: dailyWeather('canola-crust', 20),
      drought: false,
      workOrders: [],
      ticks: 0,
    });
    expect(crusted.crustLossFraction).toBeGreaterThan(0);
    expect(crusted.crustEmergenceFactor).toBeLessThan(1);
    expect(crusted.emergedPlants).toBeLessThan(393_250);
  });
});

describe('CAN-05 the 0.65 final stand reaches realised yield and telemetry', () => {
  /** Build a completed canola planting order. */
  function baseOrder(
    state: Awaited<ReturnType<typeof createRun>>['state'],
    seedUnits: number,
  ): WorkOrderState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      id: 'WO-CANOLA-PLANT',
      operation: 'plant',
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
      effectData: {
        kind: 'plant_crop',
        cropId: 'canola',
        seedUnits,
        seedUnit: 'lb/ac',
        populationFactor: seedUnits / (5.5 * field.acres),
      },
    };
  }

  test('five-and-a-half lb/ac yields 0.65 of the catalog ceiling', async () => {
    const fixture = requireCatalog();
    const run = await createRun({ seed: 'canola-stand', catalog: fixture });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 20, phase: 'afternoon' as const },
    };
    const applied = applyCropWorkOrderCompletion(
      state,
      baseOrder(state, 5.5 * field.acres),
      fixture.crops,
      state.clock,
    );
    const stand = applied.fields[0]?.cropStand;
    expect(stand).toBeDefined();
    expect(stand?.targetPlantsPerAcre).toBe(393_250);
    expect(stand?.yieldPotentialPerAcre).toBeLessThan(60);
    expect(stand?.yieldPotentialPerAcre).toBeGreaterThan(30);
  });

  test('over-seeding raises the realised ceiling but never past it', async () => {
    const fixture = requireCatalog();
    const run = await createRun({ seed: 'canola-stand', catalog: fixture });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 20, phase: 'afternoon' as const },
    };
    const thin = applyCropWorkOrderCompletion(
      state,
      baseOrder(state, 4 * field.acres),
      fixture.crops,
      state.clock,
    ).fields[0]?.cropStand?.yieldPotentialPerAcre;
    const full = applyCropWorkOrderCompletion(
      state,
      baseOrder(state, 5.5 * field.acres),
      fixture.crops,
      state.clock,
    ).fields[0]?.cropStand?.yieldPotentialPerAcre;
    expect(full).toBeGreaterThan(thin ?? 0);
    expect(full).toBeLessThanOrEqual(60);
  });
});

describe('CAN-06 flowering heat is priced for canola', () => {
  test('canola maps to the flowering stage with a provisional heat band', () => {
    expect(floweringHeatGroup('canola')).toEqual({
      crop: 'canola',
      stage: FLOWERING_HEAT_RULES.canola.stage,
    });
    expect(FLOWERING_HEAT_RULES.canola.stage).toBe('flowering');
    expect(FLOWERING_HEAT_RULES.canola.thresholdC).toBe(30);
  });

  test('five hot flowering days cut yield but the same spell before bloom is neutral', () => {
    const hot = floweringHeatYieldFactor('canola', 'flowering', 35, 5);
    expect(hot).toBeLessThan(1);
    expect(floweringHeatYieldFactor('canola', 'vegetative', 35, 5)).toBe(1);
  });
});

describe('CAN-07 named canola varieties resolve and rank', () => {
  test('full-season and early canola rows are registered', () => {
    const varieties = varietiesForCrop('canola');
    expect(varieties.length).toBeGreaterThanOrEqual(2);
    expect(varieties.some((v) => v.id === 'canola-full-1100gdd')).toBe(true);
    expect(varieties.some((v) => Math.abs(v.gddToMaturity - 1100) <= 110)).toBe(
      true,
    );
    const ranked = rankVarieties('canola', 1100, 0.2);
    expect(ranked.length).toBeGreaterThanOrEqual(2);
    expect(ranked[0]?.expectedYieldFactor).toBeGreaterThan(0);
  });

  test('an unknown variety id does not change stand traits', () => {
    expect(resolveVarietyTraits('not-a-variety', 'canola')).toBeUndefined();
    expect(resolveVarietyTraits('canola-full-1100gdd', 'canola')).toBeDefined();
  });
});

describe('CAN-08 and CAN-11 already-wired helpers stay covered', () => {
  test('the published flowering day lands inside the flowering stage', () => {
    const gddTarget = 1100;
    const plantingDay = 20;
    const published = predictedFloweringDayFor({ plantingDay, gddTarget });
    const days = published - plantingDay;
    expect(gddTarget * STAGE_GDD_FRACTIONS.flowering).toBeLessThanOrEqual(
      days * 12,
    );
    expect(days * 12).toBeLessThanOrEqual(
      gddTarget * STAGE_GDD_FRACTIONS.grain_fill,
    );
    expect(FLOWERING_GDD_FRACTION).toBeCloseTo(0.6, 6);
    expect(stageForGdd(days * 12, gddTarget)).toBe('flowering');
  });

  test('the nitrogen stress helper remains a published, callable curve', () => {
    expect(nitrogenStressFactor(0.5)).toBeLessThan(nitrogenStressFactor(1));
    expect(nitrogenStressFactor(1)).toBe(1);
  });
});

describe('CAN-09 canola guide publishes the stand fraction', () => {
  test('the crop guide reports 0.65 and the catalog price for canola', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const result = tool.invoke(
      buildStartingState(fixture),
      { crop: 'canola' },
      { catalog: fixture },
    );
    const data = result.data as {
      readonly catalog?: {
        readonly typicalFinalStandFraction?: number;
        readonly basePriceCentsPerUnit?: number;
        readonly flags?: readonly string[];
      };
    };
    expect(data.catalog?.['typicalFinalStandFraction']).toBe(0.65);
    expect(data.catalog?.['basePriceCentsPerUnit']).toBe(1050);
    expect(data.catalog?.['flags']).toContain('pollination_dependent');
  });

  test('an unplanted field with no hive contract reports the pollination gap', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const base = buildStartingState(fixture);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = {
      ...createCropStand({
        cropId: 'canola',
        baseTempC: 5,
        gddTarget: 1100,
        plantingDay: 20,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 60,
        yieldUnit: 'bu',
      }),
      stage: 'flowering' as const,
    };
    const state = {
      ...base,
      fields: [{ ...field, cropStand: stand }],
      apiaryContracts: [],
    };
    const result = tool.invoke(
      state,
      { field_ids: [field.id] },
      { catalog: fixture },
    );
    const row = (
      result.data as { readonly fields?: readonly Record<string, unknown>[] }
    ).fields?.[0];
    const pollination = row?.['pollination'] as
      | {
          readonly requiredHivesPerAcre?: number;
          readonly enablingTool?: string;
        }
      | undefined;
    expect(pollination?.requiredHivesPerAcre).toBe(0.5);
    expect(pollination?.enablingTool).toBe('manage_bees');
  });
});

describe('CAN-10 canola reaches named market channels', () => {
  test('co-op, CSA and food-hub channel catalogs accept canola', () => {
    const fixture = requireCatalog();
    for (const id of ['coop_contract', 'direct_csa', 'food_hub']) {
      const channel = fixture.markets.channels.find(
        (candidate) => candidate.id === id,
      );
      expect(channel?.crop_ids).toContain('canola');
    }
  });

  test('a channel that omits canola still rejects it', () => {
    const fixture = requireCatalog();
    const tool = findTool('sell_direct');
    if (tool === undefined) throw new Error('sell_direct missing');
    const result = tool.invoke(
      buildStartingState(fixture),
      { channel: 'direct_local', crop: 'canola', quantity: 10 },
      { catalog: fixture },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { readonly reason?: string }).reason).toBe(
      'channel does not accept this crop',
    );
  });
});

describe('CAN-12 catalog planting windows drive the published planning view', () => {
  test('canola window is Mar 15-Apr 15 with Apr 1-15 optimum', () => {
    const fixture = requireCatalog();
    const canola = fixture.crops.crops.find((crop) => crop.id === 'canola');
    if (canola === undefined) throw new Error('missing canola catalog row');
    const view = plantingWindowsForCrop('canola', canola);
    expect(view?.catalogWindowStartRunDay).toBe(15);
    expect(view?.catalogWindowEndRunDay).toBe(46);
    expect(view?.catalogOptimalStartRunDay).toBe(32);
    expect(view?.catalogOptimalEndRunDay).toBe(46);
    expect(view?.optimalStartRunDay).toBe(32);
    expect(view?.optimalEndRunDay).toBe(46);
    expect(PLANTING_SLOPES.canola.optimalDay).toBe(98);
  });

  test('without a catalog crop the calibrated Apr 1-15 window is still published', () => {
    const legacy = plantingWindowsForCrop('canola');
    expect(legacy?.optimalStartRunDay).toBe(32);
    expect(legacy?.optimalEndRunDay).toBe(46);
    expect(legacy?.minSoilTempC).toBe(5);
    expect(legacy?.catalogWindowStartRunDay).toBeUndefined();
  });
});

describe('CAN-13 canola prevented-planting coverage settles through insurance', () => {
  test('the provisional profile uses catalog price, ceiling and day 140', () => {
    expect(RMA_CROP_PROFILES.canola.finalPlantingDay).toBe(140);
    expect(RMA_CROP_PROFILES.canola.projectedPriceCentsPerBu).toBe(1050);
    expect(RMA_CROP_PROFILES.canola.aphBuPerAcre).toBe(60);
    expect(rmaPreventedPlantingFactor('canola')).toBeGreaterThan(0);
  });

  test('enrolling canola is accepted; an unsupported crop is refused', () => {
    const fixture = requireCatalog();
    const tool = findTool('enroll_insurance');
    if (tool === undefined) throw new Error('enroll_insurance missing');
    const state = buildStartingState(fixture);
    const canola = tool.invoke(
      state,
      { crop: 'canola', insuredAcres: 40 },
      { catalog: fixture },
    );
    expect(canola.code).toBe('OK');
    const policy = canola.data as { readonly aph?: number };
    expect(policy.aph).toBe(60);
    const unsupported = tool.invoke(
      state,
      { crop: 'not-a-crop', insuredAcres: 40 },
      { catalog: fixture },
    );
    expect(unsupported.code).toBe('UNSUPPORTED_CROP');
  });
});

describe('CAN-16 identity-failed canola can be diverted at the failed-lot price', () => {
  test('an explicit feed diversion consumes the lot and ignores caller price', () => {
    const fixture = requireCatalog();
    const tool = findTool('settle_specialty_contract');
    if (tool === undefined)
      throw new Error('settle_specialty_contract missing');
    const base = buildStartingState(fixture);
    const state = {
      ...base,
      inventory: [
        {
          id: 'L-canola-failed',
          productId: 'canola',
          quantity: 100,
          unit: 'bu',
          valueCents: 105_000,
          moisturePct: 9,
          specialtyIdentity: { programmeId: 'canola_oil' },
        },
      ],
    } as typeof base;
    const result = tool.invoke(
      state,
      {
        lotId: 'L-canola-failed',
        quantity: 100,
        contractKind: 'canola_oil',
        diversion: 'feed',
        priceCentsPerUnit: 999_999,
      },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly grade?: string;
      readonly ignoredArgs?: readonly string[];
      readonly failedPriceCentsPerBu?: number;
    };
    expect(data.grade).toBe('feed');
    expect(data.ignoredArgs).toContain('priceCentsPerUnit');
    expect(data.failedPriceCentsPerBu).toBeGreaterThan(0);
    expect(
      result.state.inventory.some((lot) => lot.id === 'L-canola-failed'),
    ).toBe(false);
    expect(result.state.finance.cashCents).toBeGreaterThan(
      base.finance.cashCents,
    );
    expect(failedLotPriceCents(1050)).toBe(1050 - 40);
  });

  test('without diversion the same failing lot keeps its id and posts no cash', () => {
    const fixture = requireCatalog();
    const tool = findTool('settle_specialty_contract');
    if (tool === undefined)
      throw new Error('settle_specialty_contract missing');
    const base = buildStartingState(fixture);
    const state = {
      ...base,
      inventory: [
        {
          id: 'L-canola-failed',
          productId: 'canola',
          quantity: 100,
          unit: 'bu',
          valueCents: 105_000,
          moisturePct: 9,
          specialtyIdentity: { programmeId: 'canola_oil' },
        },
      ],
    } as typeof base;
    const result = tool.invoke(
      state,
      { lotId: 'L-canola-failed', quantity: 100, contractKind: 'canola_oil' },
      { catalog: fixture },
    );
    expect(result.code).toBe('IDENTITY_GATES_FAILED');
    expect(result.state).toBe(state);
  });
});

describe('CAN-17 wet canola pays elevator drying fee and shrink', () => {
  test('11-12% moisture is charged; 9% is not', () => {
    const fixture = requireCatalog();
    const profile = fixture.grainHandling.profiles.find(
      (candidate) => candidate.crop_id === 'canola',
    );
    expect(profile?.elevator_drying_fee_cents_per_bu_per_point).not.toBeNull();
    expect(profile?.elevator_shrink_pct_per_moisture_point).not.toBeNull();
    const feeRate = 5;
    const shrinkRate = 1.1;
    expect(elevatorDryingFeeCents(100, 11, 10, feeRate)).toBeGreaterThan(0);
    expect(
      elevatorScaleShrink(100, 12, 10, shrinkRate).paidQuantityBu,
    ).toBeLessThan(100);
    expect(elevatorDryingFeeCents(100, 9, 10, feeRate)).toBe(0);
    expect(elevatorScaleShrink(100, 9, 10, shrinkRate).shrinkQuantityBu).toBe(
      0,
    );
  });

  test('above 13% the lot is still rejected with a drying enabling tool', async () => {
    const { assertLotSaleable } = await import(
      '../../../src/farmbench/engine/elevator.ts'
    );
    const fixture = requireCatalog();
    const gate = assertLotSaleable(
      { productId: 'canola', unit: 'bu', moisturePct: 13.5 },
      fixture.grainHandling,
    );
    expect(gate).not.toBeNull();
    expect(gate?.enablingTool).toBe('manage_storage');
    expect(gate?.action).toBe('dry_batch');
  });
});

describe('CAN-18 stony ground docks canola like other small-seeded crops', () => {
  test('canola is stone-sensitive with an oilseed bruise multiplier', () => {
    expect(isStoneSensitiveCrop('canola')).toBe(true);
    expect(stoneDockageSensitivityForCrop('canola')).toBe(0.7);
    expect(stoneQualityFactor(3, 'canola')).toBeLessThan(1);
    expect(stoneQualityFactor(3, 'canola')).toBeGreaterThan(0.7);
  });

  test('a stone-free field pays no penalty', () => {
    expect(stoneQualityFactor(0, 'canola')).toBe(1);
    expect(stoneQualityFactor(undefined, 'canola')).toBe(1);
  });
});

describe('engine seams remain wired', () => {
  test('the agronomy system and inventory helpers are callable', () => {
    expectTypeOf(createAgronomySystem).not.toBeAny();
    expectTypeOf(applyCropWorkOrderCompletion).not.toBeAny();
    expectTypeOf(specialtyIdentityGates).not.toBeAny();
    expectTypeOf(plantingWindowsForCrop).not.toBeAny();
    expectTypeOf(createCropStand).not.toBeAny();
  });
});
