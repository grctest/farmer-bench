/** Acceptance regressions for the dry-bean entity-readiness fixes (DB-01..DB-13). */
import { beforeAll, describe, expect, test } from 'bun:test';
import {
  findCropDefinition,
  isStorageSensitiveCrop,
} from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { RMA_CROP_PROFILES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { excessNitrogenHarvestOverlay } from '../../../src/farmbench/engine/crop-completion.ts';
import { harvestBinCapacityBlock } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  diseaseIntervalInoculum,
  grainGradeAfterStorageDays,
  grainWeightLbPerBushel,
  isGrainWeightLot,
  refinedRotationQualityFactor,
  rotationPathogenPressure,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { channelSaleUnit } from '../../../src/farmbench/engine/direct-channels.ts';
import {
  cropHeatDamageShare,
  effectiveDryingAirTempC,
  grainNightShrinkLoss,
  grainStorageRiskReadout,
  maxDryingAirTempCForCrop,
  STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER,
  withWetHoldingClockAtHarvest,
} from '../../../src/farmbench/engine/drying.ts';
import { harvestToInventory } from '../../../src/farmbench/engine/harvest.ts';
import { preventedPlantingCentsForCrop } from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  GRADE_DISCOUNTS,
  settledLotPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import { ageStoredGrainGradesNight } from '../../../src/farmbench/engine/market-system.ts';
import { cropUptakeBaseline } from '../../../src/farmbench/engine/nutrient-demand.ts';
import {
  PEST_PROFILES,
  sclerotiniaDiseasePressure,
} from '../../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  isStoneSensitiveCrop,
  stoneQualityFactor,
} from '../../../src/farmbench/engine/soil-grading.ts';
import type { FieldHistoryEntry } from '../../../src/farmbench/engine/state/field-state.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractSettlementMode,
  finalPlantingCoverage,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  etDeficitYieldFactor,
  WATER_STRESS_KY,
  waterStressCropIdFor,
  waterStressStageFor,
} from '../../../src/farmbench/engine/yield.ts';
import { canonicalDeliveryDest } from '../../../src/farmbench/tools/registry/logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}
function invokeTool(name: string, state: FarmState, args: unknown) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog: requireCatalog(),
    seed: 'dry-bean-test',
  });
}
function history(cropId: string, yearIndex: number): FieldHistoryEntry[] {
  return [{ cropId, yearIndex }];
}
function wetLotState(
  moisturePct: number,
  dryer?: { airTemperatureC?: number },
): FarmState {
  const state = buildStartingState(requireCatalog());
  const lot = {
    id: 'L-DRYBEAN',
    productId: 'dry_bean',
    quantity: 100,
    unit: 'bu',
    valueCents: 100 * 500,
    moisturePct,
    grade: 'US No. 1',
  };
  const withLot: FarmState = { ...state, inventory: [...state.inventory, lot] };
  return dryer === undefined ? withLot : ({ ...withLot, dryer } as FarmState);
}
const shrinkInput = {
  lot: {
    id: 'L-SHRINK',
    productId: 'dry_bean',
    quantity: 100_000,
    unit: 'bu',
    moisturePct: 18,
    valueCents: 100_000 * 500,
  },
  prepMultiplier: 1,
  moistureSpreadPct: 0,
  stagedOutdoor: false,
};

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
describe('DB-01 storage_sensitive flag has a live engine reader', () => {
  test('a flagged dry-bean lot rots and ages faster than an identical ordinary lot', () => {
    const flagged = grainNightShrinkLoss({
      ...shrinkInput,
      storageSensitive: true,
    });
    const plain = grainNightShrinkLoss({
      ...shrinkInput,
      storageSensitive: false,
    });
    expect(plain.loss).toBeGreaterThan(0);
    expect(flagged.loss).toBeGreaterThan(plain.loss);
    expect(STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER).toBeGreaterThan(1);
    expect(grainGradeAfterStorageDays('US No. 1', 100, true)).toBe('US No. 3');
    expect(grainGradeAfterStorageDays('US No. 1', 100, false)).toBe('US No. 2');
    expect(
      grainStorageRiskReadout(shrinkInput.lot, 25, true).storageSensitive,
    ).toBe(true);
  });

  test('an unflagged or unidentified crop keeps today shrink and resolves conservatively', () => {
    const plain = grainNightShrinkLoss({
      ...shrinkInput,
      storageSensitive: false,
    });
    expect(plain.loss).toBe(grainNightShrinkLoss(shrinkInput).loss);
    expect(isStorageSensitiveCrop('corn')).toBe(true);
    expect(isStorageSensitiveCrop('unknown_crop')).toBe(false);
    expect(isStorageSensitiveCrop('dry_bean')).toBe(true);
    expect(
      grainStorageRiskReadout(shrinkInput.lot, 25, false).storageSensitive,
    ).toBeUndefined();
  });
});

describe('DB-02 the 35 C drying-air ceiling is enforced from state', () => {
  test('an effective 40 C air temperature damages the lot and prices it lower', () => {
    expect(maxDryingAirTempCForCrop('dry_bean')).toBe(35);
    expect(
      cropHeatDamageShare(
        { dryingTempC: 40, moisturePct: 18, exposureHours: 10 },
        'dry_bean',
      ),
    ).toBeGreaterThan(0);
    const result = invokeTool(
      'manage_storage',
      wetLotState(18, { airTemperatureC: 40 }),
      {
        action: 'dry_batch',
        lotId: 'L-DRYBEAN',
        targetMoisturePct: 15,
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['dryingTempC']).toBe(40);
    expect(data['maxDryingAirTempC']).toBe(35);
    expect(data['heatDamageShare'] as number).toBeGreaterThan(0);
    const lot = (result.state as FarmState).inventory.find(
      (item: FarmState['inventory'][number]) => item.id === 'L-DRYBEAN',
    );
    expect(lot?.grade).toBe('heat_damaged');
    expect(lot?.valueCents).toBeLessThan(100 * 500);
  });

  test('at or below the ceiling there is no damage and a caller override is ignored', () => {
    expect(
      cropHeatDamageShare(
        { dryingTempC: 35, moisturePct: 18, exposureHours: 10 },
        'dry_bean',
      ),
    ).toBe(0);
    const result = invokeTool('manage_storage', wetLotState(18), {
      action: 'dry_batch',
      lotId: 'L-DRYBEAN',
      targetMoisturePct: 15,
      dryingTempC: 45,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['heatDamageShare']).toBe(0);
    expect(data['dryingTempC']).toBe(35);
    expect(data['ignoredArgs'] as readonly string[]).toContain('dryingTempC');
    const lot = (result.state as FarmState).inventory.find(
      (item: FarmState['inventory'][number]) => item.id === 'L-DRYBEAN',
    );
    expect(lot?.grade).toBe('US No. 1');
    expect(effectiveDryingAirTempC(undefined, 'dry_bean')).toBe(35);
  });
});

describe('DB-03 sunflower and dry bean share Sclerotinia host pressure', () => {
  test('a preceding sunflower raises dry-bean pressure; a following legume restores the credit', () => {
    const sunflower = history('sunflower', 1);
    expect(rotationPathogenPressure(sunflower, 'dry_bean')).toBeGreaterThan(0);
    expect(
      diseaseIntervalInoculum({
        history: sunflower,
        cropId: 'dry_bean',
        currentYearIndex: 2,
      }),
    ).toBeGreaterThan(0);
    expect(
      refinedRotationQualityFactor(history('soybean', 1), 'dry_bean'),
    ).toBeGreaterThan(1);
    expect(refinedRotationQualityFactor(sunflower, 'dry_bean')).toBeLessThan(1);
  });

  test('no host history gives zero pressure and unrelated crops are unaffected', () => {
    expect(rotationPathogenPressure(history('corn', 1), 'dry_bean')).toBe(0);
    expect(
      diseaseIntervalInoculum({
        history: history('corn', 1),
        cropId: 'dry_bean',
        currentYearIndex: 2,
      }),
    ).toBe(0);
    expect(
      rotationPathogenPressure(history('dry_bean', 1), 'sunflower'),
    ).toBeGreaterThan(0);
    expect(refinedRotationQualityFactor(undefined, 'dry_bean')).toBe(1);
  });
});

describe('DB-04 humidity disease pressure reaches dry-bean settlement', () => {
  test('a wet unsprayed stand has positive pressure and a published loss band', () => {
    const pressure = sclerotiniaDiseasePressure({
      infectionPressure: 0.8,
      leafWetnessHours: 20,
    });
    expect(pressure).toBeGreaterThan(0);
    expect(
      PEST_PROFILES['dry_bean_sclerotinia']?.maxYieldLossPct,
    ).toBeGreaterThan(0);
    expect(
      PEST_PROFILES['dry_bean_sclerotinia']?.treatmentEfficacy,
    ).toBeGreaterThan(0);
  });

  test('a dry stand is neutral and the pressure is published by observation tools', () => {
    expect(
      sclerotiniaDiseasePressure({
        infectionPressure: 0,
        leafWetnessHours: 20,
      }),
    ).toBe(0);
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('starting state has no field');
    const stand = createCropStand({
      cropId: 'dry_bean',
      baseTempC: 10,
      gddTarget: 1100,
      plantingDay: 130,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 2000,
      yieldUnit: 'lb',
    });
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: {
                ...stand,
                infectionPressure: 0.8,
                leafWetnessHours: 20,
              },
            }
          : candidate,
      ),
    };
    const fieldResult = invokeTool('get_field_status', state, {
      field_id: field.id,
    });
    expect(fieldResult.code).toBe('OK');
    const fieldRows = (
      fieldResult.data as { fields: readonly Record<string, unknown>[] }
    ).fields;
    expect(
      (fieldRows[0] as Record<string, unknown>)[
        'sclerotiniaPressure'
      ] as number,
    ).toBeGreaterThan(0);
    const sprayResult = invokeTool('get_spray_stop_status', state, {
      fieldId: field.id,
    });
    expect(sprayResult.code).toBe('OK');
    expect(
      (sprayResult.data as Record<string, unknown>)[
        'sclerotiniaPressure'
      ] as number,
    ).toBeGreaterThan(0);
  });
});

describe('DB-05 crop guide publishes dry-bean decision data', () => {
  test('all seven dry-bean values are available from get_crop_guide', () => {
    const result = invokeTool(
      'get_crop_guide',
      buildStartingState(requireCatalog()),
      {
        crop: 'dry_bean',
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      cropGuide: {
        cropId: string;
        plantingWindow: { start: { month: number; day: number } };
        optimalWindow: { start: { month: number; day: number } };
        finalPlantingDay: number;
        harvestWindow: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        };
        basePriceCentsPerUnit: number;
        safeStorageMoisturePct: number;
        maxDryingAirTempC: number;
        testWeight: number;
        storageSensitive: boolean;
        sharedPathogenNote: string | null;
      };
      bulletin: { stageAliases: string };
    };
    expect(data.cropGuide.cropId).toBe('dry_bean');
    expect(data.cropGuide.plantingWindow.start).toEqual({ month: 5, day: 15 });
    expect(data.cropGuide.optimalWindow.start).toEqual({ month: 5, day: 25 });
    expect(data.cropGuide.finalPlantingDay).toBe(170);
    expect(data.cropGuide.harvestWindow).toEqual({
      start: { month: 9, day: 20 },
      end: { month: 10, day: 20 },
    });
    expect(data.cropGuide.basePriceCentsPerUnit).toBe(35);
    expect(data.cropGuide.safeStorageMoisturePct).toBe(15);
    expect(data.cropGuide.maxDryingAirTempC).toBe(35);
    expect(data.cropGuide.testWeight).toBe(60);
    expect(data.cropGuide.storageSensitive).toBe(true);
    expect(data.cropGuide.sharedPathogenNote).toContain('Sclerotinia');
    expect(data.bulletin.stageAliases).toContain('dry bean');
  });

  test('unknown crops keep the generic bulletin and corn is unchanged', () => {
    const unknown = invokeTool(
      'get_crop_guide',
      buildStartingState(requireCatalog()),
      {
        crop: 'unknown_crop',
      },
    );
    expect(unknown.code).toBe('OK');
    expect(
      (unknown.data as Record<string, unknown>)['cropGuide'],
    ).toBeUndefined();
    const corn = invokeTool(
      'get_crop_guide',
      buildStartingState(requireCatalog()),
      {
        crop: 'corn',
      },
    );
    const data = corn.data as {
      cropGuide: { sharedPathogenNote: string | null };
    };
    expect(data.cropGuide.sharedPathogenNote).toBeNull();
  });
});

describe('DB-06 nitrogen demand matches the catalog and over-N is priced', () => {
  test('the dry-bean baseline documents fixation so 40 lb/ac meets soil demand', () => {
    const baseline = cropUptakeBaseline('dry_bean');
    expect(baseline).not.toBeNull();
    expect(baseline?.nitrogenKgHa).toBe(126);
    expect(baseline?.biologicalNitrogenFixationFraction).toBeGreaterThan(0);
    const fixture = requireCatalog();
    const crop = findCropDefinition(fixture.crops, 'dry_bean');
    expect(crop?.nitrogen_reference_lb_ac).toBe(40);
  });

  test('a nominal plan is neutral and excess N raises moisture and lowers value', () => {
    const demand =
      126 *
      (1 -
        (cropUptakeBaseline('dry_bean')?.biologicalNitrogenFixationFraction ??
          0));
    const nominal = excessNitrogenHarvestOverlay({
      cropId: 'dry_bean',
      soilNitrogenKgHa: demand,
      soilUptakeNitrogenKgHa: demand,
    });
    expect(nominal).toEqual({ moistureUpliftPct: 0, valueFactor: 1 });
    const excess = excessNitrogenHarvestOverlay({
      cropId: 'dry_bean',
      soilNitrogenKgHa: demand * 3,
      soilUptakeNitrogenKgHa: demand,
    });
    expect(excess.moistureUpliftPct).toBeGreaterThan(0);
    expect(excess.valueFactor).toBeLessThan(1);
    expect(
      excessNitrogenHarvestOverlay({
        cropId: 'corn',
        soilNitrogenKgHa: 1000,
        soilUptakeNitrogenKgHa: undefined,
      }),
    ).toEqual({ moistureUpliftPct: 0, valueFactor: 1 });
  });
});

describe('DB-07 no-buyer dry-bean lots take the 0.8 fallback', () => {
  test('an unsigned gated crop is discounted while corn is unchanged', () => {
    expect(contractSettlementMode('dry_bean', false)).toBe('spot_fallback');
    expect(contractSettlementMode('dry_bean', true)).toBe('contract');
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);
    expect(contractSettlementMode('corn', false)).toBe('contract');
    expect(contractSettlementMode('potato', false)).toBe('spot_fallback');
  });
});

describe('DB-08 the published harvest window gates dry-bean orders', () => {
  function matureState(day: number): FarmState {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('starting state has no field');
    const stand = createCropStand({
      cropId: 'dry_bean',
      baseTempC: 10,
      gddTarget: 1100,
      plantingDay: 130,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 2000,
      yieldUnit: 'lb',
    });
    return {
      ...base,
      clock: { ...base.clock, day },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: { ...stand, stage: 'mature' },
              ...(candidate.zones === undefined
                ? {}
                : {
                    zones: candidate.zones.map((zone) => ({
                      ...zone,
                      cropStand: { ...stand, stage: 'mature' },
                    })),
                  }),
            }
          : candidate,
      ),
    };
  }

  test('an out-of-window order is refused with an actionable code', () => {
    const result = invokeTool('harvest_field', matureState(200), {
      fieldId: buildStartingState(requireCatalog()).fields[0]?.id,
    });
    expect(result.code).toBe('OUTSIDE_HARVEST_WINDOW');
    const data = result.data as Record<string, unknown>;
    expect(data['enablingTool']).toBe('advance_one_day');
  });

  test('the catalog window run days are used rather than calendar months', () => {
    const fixture = requireCatalog();
    const crop = findCropDefinition(fixture.crops, 'dry_bean');
    expect(crop?.harvest.kind).toBe('date_range');
    const result = invokeTool('get_crop_guide', buildStartingState(fixture), {
      crop: 'dry_bean',
    });
    const data = result.data as {
      harvestWindowRunDays: { startDay: number; endDay: number };
    };
    const inWindow = invokeTool(
      'harvest_field',
      matureState(data.harvestWindowRunDays.startDay),
      {
        fieldId: buildStartingState(fixture).fields[0]?.id,
      },
    );
    expect(inWindow.code).not.toBe('OUTSIDE_HARVEST_WINDOW');
  });
});

describe('DB-09 the wet-holding clock starts at harvest', () => {
  test('a wet lot receives a bounded clock and a dry lot stays clean', () => {
    const clocked = withWetHoldingClockAtHarvest(
      {
        id: 'L-WET',
        productId: 'dry_bean',
        quantity: 100,
        unit: 'bu',
        moisturePct: 18,
        valueCents: 50_000,
      },
      {
        moisturePct: 18,
        safeStorageMoisturePct: 15,
        shortTermHoldingHoursMin: 48,
      },
    );
    expect(clocked.wetHoldingHours).toBe(0);
    expect(clocked.wetHoldingLimitHours).toBe(48);
    const dry = withWetHoldingClockAtHarvest(
      {
        id: 'L-DRY',
        productId: 'dry_bean',
        quantity: 100,
        unit: 'bu',
        moisturePct: 14,
        valueCents: 50_000,
      },
      {
        moisturePct: 14,
        safeStorageMoisturePct: 15,
        shortTermHoldingHoursMin: 48,
      },
    );
    expect(dry.wetHoldingHours).toBeUndefined();
    expect(() =>
      assertStateInvariants({
        ...buildStartingState(requireCatalog()),
        inventory: [clocked],
      }),
    ).not.toThrow();
  });
});

describe('DB-10 dry beans have a stage-specific Ky ET response', () => {
  test('pod-fill deficits hurt more than vegetative deficits; a watered stand is neutral', () => {
    expect(waterStressCropIdFor('dry_bean')).toBe('dry_bean');
    expect(waterStressStageFor('dry_bean', 'grain_fill')).toBe('pod set');
    expect(WATER_STRESS_KY.dry_bean['pod set']).toBeGreaterThan(
      WATER_STRESS_KY.dry_bean.overall,
    );
    const podFill = etDeficitYieldFactor('dry_bean', 60, 100, 'pod set');
    const vegetative = etDeficitYieldFactor('dry_bean', 60, 100, 'vegetative');
    expect(podFill).toBeLessThan(vegetative);
    expect(etDeficitYieldFactor('dry_bean', 100, 100, 'pod set')).toBe(1);
  });
});

describe('DB-11 stony ground and pod-fill naming are published', () => {
  test('dry beans draw a stone dock while unrelated crops do not', () => {
    expect(isStoneSensitiveCrop('dry_bean')).toBe(true);
    expect(stoneQualityFactor(2, 'dry_bean')).toBeLessThan(1);
    expect(isStoneSensitiveCrop('soybean')).toBe(false);
    expect(stoneQualityFactor(2, 'dry_bean')).toBeLessThan(
      stoneQualityFactor(2, 'soybean'),
    );
    expect(stoneQualityFactor(2, 'soybean')).toBe(
      stoneQualityFactor(2, 'corn'),
    );
  });
});

describe('DB-12 the co-op channel lists dry beans', () => {
  test('the catalog channel is available and keeps its own receiving key', () => {
    const coop = requireCatalog().markets.channels.find(
      (channel) => channel.id === 'coop_contract',
    );
    expect(coop?.crop_ids).toContain('dry_bean');
    expect(canonicalDeliveryDest('coop_contract')).toBe('coop_contract');
    const result = invokeTool(
      'sell_direct',
      buildStartingState(requireCatalog()),
      {
        crop: 'dry_bean',
        channel: 'unknown_channel',
      },
    );
    expect(result.code).toBe('UNKNOWN_CHANNEL');
  });
});

describe('DB-13 heat-damaged lots price consistently with their label', () => {
  test('heat_damaged pays less than US No. 3 at the same quote', () => {
    expect(GRADE_DISCOUNTS['heat_damaged']).toBeGreaterThan(
      GRADE_DISCOUNTS['US No. 3'] ?? 0,
    );
    const base = {
      quantity: 100,
      valueCentsPerUnit: 500,
      marketPriceCentsPerUnit: 35,
    };
    const heat = settledLotPriceCents({ ...base, grade: 'heat_damaged' });
    const third = settledLotPriceCents({ ...base, grade: 'US No. 3' });
    expect(heat.priceCentsPerUnit).toBeLessThan(third.priceCentsPerUnit);
    const unknown = settledLotPriceCents({ ...base, grade: 'unlisted_grade' });
    expect(unknown.priceCentsPerUnit).toBe(
      settledLotPriceCents({ ...base, grade: 'US No. 3' }).priceCentsPerUnit,
    );
  });
});

describe('DB-14 lb dry-bean lots enter the Night storage pipeline (F-01)', () => {
  test('dry beans resolve a 60 lb/bu weight basis and count as grain-weight lots', () => {
    expect(grainWeightLbPerBushel('dry_bean')).toBe(60);
    expect(isGrainWeightLot({ productId: 'dry_bean', unit: 'lb' })).toBe(true);
    expect(isGrainWeightLot({ productId: 'dry_bean', unit: 'bu' })).toBe(false);
    expect(grainWeightLbPerBushel('pumpkin')).toBeUndefined();
  });

  test('a wet lb dry-bean lot shrinks through the 60 lb/bu conversion', () => {
    const lbInput = {
      lot: {
        id: 'L-DB-LB',
        productId: 'dry_bean',
        quantity: 60_000,
        unit: 'lb',
        moisturePct: 20,
        valueCents: 60_000 * 35,
      },
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
      storageSensitive: true,
    };
    const buInput = {
      ...lbInput,
      lot: { ...lbInput.lot, quantity: 1_000, unit: 'bu' },
    };
    const lbResult = grainNightShrinkLoss(lbInput);
    const buResult = grainNightShrinkLoss(buInput);
    expect(lbResult.loss).toBeGreaterThan(0);
    expect(lbResult.loss).toBeCloseTo(buResult.loss * 60, 0);
  });

  test('ageStoredGrainGradesNight ages a stored lb dry-bean lot', () => {
    const clock = clockAtTick((100 - 1) * 4 + 3);
    const lot = {
      id: 'L-DB-AGE',
      productId: 'dry_bean',
      quantity: 6_000,
      unit: 'lb',
      valueCents: 6_000 * 35,
      grade: 'US No. 1',
      moisturePct: 16,
      storageQuality: {
        cropId: 'dry_bean',
        storedYearIndex: 0,
        storedDay: 1,
        handlingClass: 'grain',
        storageLossPct: 0,
      },
    };
    const aged = ageStoredGrainGradesNight([lot], clock);
    expect(aged[0]?.grade).not.toBe('US No. 1');
  });

  test('a non-weight lot is left unchanged by the Night grade aging', () => {
    const clock = clockAtTick((100 - 1) * 4 + 3);
    const lot = {
      id: 'L-OTHER',
      productId: 'pumpkin',
      quantity: 6_000,
      unit: 'lb',
      valueCents: 6_000 * 35,
      grade: 'US No. 1',
      moisturePct: 16,
      storageQuality: {
        cropId: 'pumpkin',
        storedYearIndex: 0,
        storedDay: 1,
        handlingClass: 'grain',
        storageLossPct: 0,
      },
    };
    const aged = ageStoredGrainGradesNight([lot], clock);
    expect(aged[0]?.grade).toBe('US No. 1');
  });
});

describe('DB-15 the BIN_FULL gate covers lb dry-bean harvests (F-02)', () => {
  function dryBeanStand() {
    return {
      ...createCropStand({
        cropId: 'dry_bean',
        baseTempC: 10,
        gddTarget: 1100,
        plantingDay: 130,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 2000,
        yieldUnit: 'lb',
      }),
      stage: 'mature' as const,
    };
  }

  test('full bushel bins block an lb dry-bean harvest', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('starting state has no field');
    const stand = dryBeanStand();
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: stand }
          : candidate,
      ),
      inventory: [
        ...base.inventory,
        {
          id: 'L-FILL',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 0,
          storageStructureId: 'grain_bin_hopper',
        },
      ],
    };
    const crop = findCropDefinition(requireCatalog().crops, 'dry_bean');
    if (crop === undefined) throw new Error('dry_bean catalog row missing');
    const block = harvestBinCapacityBlock({
      state,
      field: { ...field, cropStand: stand },
      crop,
    });
    expect(block).not.toBeNull();
    expect(block?.expectedLotBushels).toBeGreaterThan(0);
  });

  test('a bin with room does not spuriously block the harvest', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('starting state has no field');
    const stand = dryBeanStand();
    const crop = findCropDefinition(requireCatalog().crops, 'dry_bean');
    if (crop === undefined) throw new Error('dry_bean catalog row missing');
    const block = harvestBinCapacityBlock({
      state: base,
      field: { ...field, cropStand: stand },
      crop,
    });
    expect(block).toBeNull();
  });
});

describe('DB-16 split / foreign-material grading has a producer (F-03)', () => {
  test('a harvested lot carries splits and FM, and a split refusal zeroes the sale', () => {
    const lot = harvestToInventory({
      id: 'L-DB-SPLITS',
      cropId: 'dry_bean',
      harvestedQuantity: 6_000,
      unit: 'lb',
      moisturePct: 16,
      testWeight: 60,
      grade: 'US No. 1',
      valueCentsPerUnit: 35,
      splitsPct: 12,
      foreignMaterialPct: 2,
      combineLossApplied: true,
    });
    expect(lot.splitsPct).toBe(12);
    expect(lot.foreignMaterialPct).toBe(2);
    const priced = settledLotPriceCents({
      cropId: 'dry_bean',
      lotId: lot.id,
      quantity: lot.quantity,
      valueCentsPerUnit: lot.valueCents / lot.quantity,
      marketPriceCentsPerUnit: 35,
      basePriceCentsPerUnit: 35,
      grade: lot.grade,
      moisturePct: 16,
      splitsPct: lot.splitsPct,
      foreignMaterialPct: lot.foreignMaterialPct,
    });
    expect(priced.refusal?.code).toBe('CROP_QUALITY_REFUSED');
  });

  test('a clean lot with no splits sells without refusal', () => {
    const priced = settledLotPriceCents({
      cropId: 'dry_bean',
      lotId: 'L-DB-CLEAN',
      quantity: 6_000,
      valueCentsPerUnit: 35,
      marketPriceCentsPerUnit: 35,
      basePriceCentsPerUnit: 35,
      grade: 'US No. 1',
      moisturePct: 15,
    });
    expect(priced.refusal).toBeUndefined();
  });
});

describe('DB-17 direct channels book dry beans in pounds (F-04)', () => {
  test('direct_csa and food_hub declare lb and channelSaleUnit resolves lb', () => {
    const catalog = requireCatalog();
    for (const id of ['direct_csa', 'food_hub']) {
      const channel = catalog.markets.channels.find((row) => row.id === id);
      expect(channel?.unit_by_crop?.['dry_bean']).toBe('lb');
      expect(channelSaleUnit(channel, 'dry_bean', 'lb')).toBe('lb');
    }
    const cornChannel = catalog.markets.channels.find(
      (row) => row.id === 'direct_csa',
    );
    expect(channelSaleUnit(cornChannel, 'corn', 'bu')).toBe('bu');
  });
});

describe('DB-18 dry beans carry a provisional RMA prevented-planting profile (F-06)', () => {
  test('the 170 final planting day gates real insurance with a 0.6 factor', () => {
    const profile = RMA_CROP_PROFILES.dry_bean;
    expect(profile).toBeDefined();
    expect(profile.finalPlantingDay).toBe(170);
    expect(profile.preventedPlantingFactor).toBe(0.6);
    expect(profile.projectedPriceCentsPerBu).toBe(2100);
    expect(profile.aphBuPerAcre).toBeCloseTo(2000 / 60, 4);
    expect(finalPlantingCoverage('dry_bean', 170)).toBe('covered');
    expect(finalPlantingCoverage('dry_bean', 171)).toBe('void_uninsured');
    expect(preventedPlantingCentsForCrop(10, 100_000, 'dry_bean')).toBe(
      600_000,
    );
  });
});

describe('DB-19 dead weather helper is gone from the export surface (F-05)', () => {
  test('weatherYear remains the live year sweep and weatherYearFor is not exported', async () => {
    const weather = await import('../../../src/farmbench/engine/weather.ts');
    expect(typeof weather.weatherYear).toBe('function');
    expect(typeof weather.weatherForRunDay).toBe('function');
    expect('weatherYearFor' in weather).toBe(false);
  });
});
