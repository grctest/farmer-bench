/** Acceptance regressions for the sorghum entity-readiness findings (F-01..F-12). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { etWaterQualityFactor } from '../../../src/farmbench/engine/agronomy.ts';
import {
  grainGradeAfterDrying,
  grainMoistureBandsForCrop,
  grainTestWeightBand,
  rotationPathogenPressure,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { floweringHeatGroup } from '../../../src/farmbench/engine/crop-zones.ts';
import {
  grainStorageRiskReadout,
  STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER,
} from '../../../src/farmbench/engine/drying.ts';
import { assertLotSaleable } from '../../../src/farmbench/engine/elevator.ts';
import { harvestGrade } from '../../../src/farmbench/engine/harvest.ts';
import { cropUptakeShapes } from '../../../src/farmbench/engine/nutrient-demand.ts';
import {
  SMALL_GRAIN_N_CROPS,
  smallGrainNitrogenRecommendation,
} from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { specialtyProgrammePremiumCentsPerBu } from '../../../src/farmbench/engine/specialty-contracts.ts';
import {
  calibratedPlantingCropForCrop,
  calibratedPlantingYieldFactor,
  floweringHeatYieldFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { varietiesForCrop } from '../../../src/farmbench/engine/varieties.ts';
import {
  WATER_STRESS_KY,
  waterStressCropIdFor,
  waterStressStageFor,
} from '../../../src/farmbench/engine/yield.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-sorghum]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

describe('F-01 explicit published sorghum drought-hedge Ky with telemetry', () => {
  test('sorghum maps to a shallow published curve, flatter than corn', () => {
    expect(waterStressCropIdFor('sorghum')).toBe('sorghum');
    expect(WATER_STRESS_KY.sorghum.overall).toBeGreaterThan(0);
    expect(WATER_STRESS_KY.sorghum.overall).toBeLessThan(
      WATER_STRESS_KY.corn.overall,
    );
    expect(WATER_STRESS_KY.sorghum.overall).toBeLessThan(
      WATER_STRESS_KY.corn.VT_R1,
    );
    expect(waterStressStageFor('sorghum', 'boot')).toBe('overall');
  });

  test('identical ET deficits cut corn more than sorghum; telemetry is emitted', () => {
    const base = {
      legacyWaterQuality: 1,
      etActualMm: 60,
      etPotentialMm: 100,
    };
    const sorghum = etWaterQualityFactor({
      ...base,
      cropId: 'sorghum',
      stage: 'flowering',
    });
    const corn = etWaterQualityFactor({
      ...base,
      cropId: 'corn',
      stage: 'flowering',
    });
    expect(sorghum).toBeGreaterThan(corn);
    expect(corn).toBeLessThan(1);
    // A mapped crop with an unmapped stage still publishes a Ky stage, which
    // is the condition the agronomy tick uses to emit etDeficitFactor.
    expect(waterStressStageFor('sorghum', 'planted')).not.toBeUndefined();
  });

  test('unmapped crops keep the legacy no-overlay path and no telemetry stage', () => {
    expect(waterStressCropIdFor('pumpkin')).toBeUndefined();
    expect(waterStressStageFor(undefined, 'flowering')).toBeUndefined();
    expect(
      etWaterQualityFactor({
        cropId: 'pumpkin',
        stage: 'flowering',
        legacyWaterQuality: 0.8,
        etActualMm: 60,
        etPotentialMm: 100,
      }),
    ).toBe(0.8);
  });
});

describe('F-02 profile-driven harvest grade, regrade and test weight', () => {
  test('sorghum uses its 14% ideal ceiling and 13.5% safe band', () => {
    const bands = grainMoistureBandsForCrop('sorghum');
    expect(bands.gradeCeilingPct).toBe(14);
    expect(bands.safeMaxPct).toBe(13.5);
    expect(bands.dryingGatePct).toBe(14);
    expect(harvestGrade(22, 56, bands.gradeCeilingPct, 56)).toBe(
      'high moisture',
    );
    expect(grainTestWeightBand('sorghum', 1).testWeightLbPerBu).toBe(56);
    expect(grainGradeAfterDrying('high moisture', 13.5, bands.safeMaxPct)).toBe(
      'US No. 1',
    );
  });

  test('corn keeps its 15.5 grade and uncapped test weight (no cross-crop drift)', () => {
    expect(grainMoistureBandsForCrop('corn').gradeCeilingPct).toBe(15.5);
    expect(harvestGrade(15.5, 58, 15.5, 54)).toBe('US No. 1');
    expect(
      grainTestWeightBand('corn', 1).testWeightLbPerBu,
    ).toBeGreaterThanOrEqual(58);
  });

  test('undried and legacy regrade paths keep the wet haircut/downgrade', () => {
    expect(harvestGrade(18, 56, 14, 56)).toBe('high moisture');
    expect(grainGradeAfterDrying('high moisture', 13.5)).toBe('US No. 2');
    expect(grainGradeAfterDrying('high moisture', 16)).toBe('US No. 3');
  });
});

describe('F-03 uniform severe-moisture gate at every sale outlet', () => {
  test('an 18.5% sorghum lot is rejected with one shared gate descriptor', () => {
    const fixture = requireCatalog();
    const gate = assertLotSaleable(
      { productId: 'sorghum', unit: 'bu', moisturePct: 18.5 },
      fixture.grainHandling,
    );
    expect(gate).not.toBeNull();
    expect(gate?.severeMoistureGatePct).toBe(18);
    expect(gate?.enablingTool).toBe('manage_storage');
    expect(gate?.action).toBe('dry_batch');
  });

  test('settle_elevator rejects a wet lot without mutating state', () => {
    const fixture = requireCatalog();
    const tool = findTool('settle_elevator');
    if (tool === undefined) throw new Error('settle_elevator missing');
    const base = buildStartingState(fixture);
    const state = {
      ...base,
      inventory: [
        {
          id: 'L-sorghum-wet',
          productId: 'sorghum',
          quantity: 100,
          unit: 'bu',
          valueCents: 45_000,
          moisturePct: 18.5,
          storageStructureId: 'elevator',
        },
      ],
    } as typeof base;
    const result = tool.invoke(
      state,
      { lotId: 'L-sorghum-wet' },
      { catalog: fixture },
    );
    expect(result.code).toBe('ELEVATOR_REJECTED');
    expect(result.state).toBe(state);
  });

  test('a dried 13.5% lot is saleable and non-grain lots are unaffected', () => {
    const fixture = requireCatalog();
    expect(
      assertLotSaleable(
        { productId: 'sorghum', unit: 'bu', moisturePct: 13.5 },
        fixture.grainHandling,
      ),
    ).toBeNull();
    expect(
      assertLotSaleable(
        { productId: 'pumpkin', unit: 'bu', moisturePct: 30 },
        fixture.grainHandling,
      ),
    ).toBeNull();
  });
});

describe('F-04 identity flags are consumed', () => {
  test('storage_sensitive increases the next-day storage-risk readout', () => {
    const lot = {
      id: 'L-storage',
      quantity: 100,
      moisturePct: 20,
      wetHoldingHours: 48,
      wetHoldingLimitHours: 36,
    };
    const plain = grainStorageRiskReadout(lot, 25, false);
    const sensitive = grainStorageRiskReadout(lot, 25, true);
    expect(sensitive.nextDaySpoilagePct).toBeCloseTo(
      plain.nextDaySpoilagePct * STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER,
      1,
    );
    expect(sensitive.storageSensitive).toBe(true);
    expect(plain.storageSensitive).toBeUndefined();
  });

  test('a non-sensitive lot keeps the neutral readout', () => {
    const readout = grainStorageRiskReadout(
      { id: 'L-dry', quantity: 100, moisturePct: 12, wetHoldingHours: 0 },
      25,
      false,
    );
    expect(readout.status).toBe('dry_safe');
    expect(readout.storageSensitive).toBeUndefined();
  });
});

describe('F-05 sorghum flowering-heat rule', () => {
  test('a 39 C five-day dome blasts sorghum but 36 C is tolerated', () => {
    const group = floweringHeatGroup('sorghum');
    expect(group?.crop).toBe('sorghum');
    expect(
      floweringHeatYieldFactor('sorghum', 'flowering', 39, 5),
    ).toBeLessThan(1);
    expect(floweringHeatYieldFactor('sorghum', 'flowering', 36, 5)).toBe(1);
    expect(floweringHeatYieldFactor('sorghum', 'flowering', 38, 5)).toBe(1);
  });

  test('corn heat behaviour and non-flowering sorghum stay unchanged', () => {
    expect(floweringHeatYieldFactor('corn', 'VT_R1', 39, 5)).toBeLessThan(
      floweringHeatYieldFactor('sorghum', 'flowering', 39, 5),
    );
    expect(floweringHeatYieldFactor('sorghum', 'vegetative', 39, 5)).toBe(1);
    expect(floweringHeatGroup('soybean')?.crop).toBe('soybean');
  });
});

describe('F-06 calibrated sorghum planting tiers', () => {
  test('Jun 21 takes the calibrated tier penalty; May 25 does not', () => {
    expect(calibratedPlantingCropForCrop('sorghum')).toBe('sorghum');
    expect(calibratedPlantingYieldFactor('sorghum', 145)).toBe(1);
    expect(calibratedPlantingYieldFactor('sorghum', 171)).toBe(1);
    expect(calibratedPlantingYieldFactor('sorghum', 172)).toBeLessThan(1);
  });

  test('corn and soybean calibrated factors are unchanged', () => {
    expect(calibratedPlantingYieldFactor('corn', 110)).toBe(1);
    expect(calibratedPlantingYieldFactor('soybean', 115)).toBe(1);
    expect(calibratedPlantingYieldFactor('corn', 141)).toBeLessThan(1);
  });
});

describe('F-07/F-08 crop-sorghum observability in public tools', () => {
  test('guide publishes the sorghum window, deadline, boot stage and safe band', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const state = buildStartingState(fixture);
    const result = tool.invoke(
      state,
      { crop: 'sorghum' },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      window: {
        planting: {
          start: { month: number; day: number };
          end: { month: number; day: number };
        };
        finalPlantingDay?: number;
      };
      bulletin: { stages: readonly string[]; thresholds: { moisture: string } };
    };
    expect(data.window.planting.start).toEqual({ month: 5, day: 15 });
    expect(data.window.planting.end).toEqual({ month: 7, day: 5 });
    expect(data.window.finalPlantingDay).toBe(170);
    expect(data.bulletin.stages).toContain('boot');
    expect(data.bulletin.thresholds.moisture).toContain('13–13.5');
  });

  test('other crops keep the old guide shape (no boot or deadline field)', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const result = tool.invoke(
      buildStartingState(fixture),
      { crop: 'corn' },
      { catalog: fixture },
    );
    const data = result.data as {
      window: { finalPlantingDay?: number };
      bulletin: { stages: readonly string[]; thresholds: { moisture: string } };
    };
    expect(data.window.finalPlantingDay).toBeUndefined();
    expect(data.bulletin.stages).not.toContain('boot');
    expect(data.bulletin.thresholds.moisture).toContain('15.5');
  });

  test('field status publishes numeric stress and enabling tool for sorghum', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const base = buildStartingState(fixture);
    const stand = createCropStand({
      cropId: 'sorghum',
      baseTempC: 10,
      gddTarget: 1300,
      plantingDay: 145,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 110,
      yieldUnit: 'bu',
    });
    const state = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: stand,
              soil: { ...field.soil, nitrogenKgHa: 5 },
            }
          : field,
      ),
    } as typeof base;
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      { catalog: fixture },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(typeof row?.['waterStress']).toBe('number');
    expect(typeof row?.['nitrogenStress']).toBe('number');
    expect(typeof row?.['daysBehind']).toBe('number');
    expect(row?.['nextEnablingTool']).toBe('fertilise_field');
  });
});

describe('F-09 sorghum nitrogen recommendation is catalog-referenced', () => {
  test('sorghum has its own uptake shape and a 100 lb/ac recommendation', () => {
    expect(SMALL_GRAIN_N_CROPS.has('sorghum')).toBe(true);
    expect(cropUptakeShapes('sorghum')).not.toEqual(cropUptakeShapes('corn'));
    const guidance = smallGrainNitrogenRecommendation({
      cropId: 'sorghum',
      nitrogenReferenceLbAc: 100,
    });
    expect(guidance?.recommendedRateLbNPerAcre).toBe(100);
    expect(guidance?.maximumRateLbNPerAcre).toBe(110);
  });

  test('over-application exceeds the published band', () => {
    const guidance = smallGrainNitrogenRecommendation({
      cropId: 'sorghum',
      nitrogenReferenceLbAc: 100,
    });
    expect(160).toBeGreaterThan(guidance?.maximumRateLbNPerAcre ?? Infinity);
    expect(
      smallGrainNitrogenRecommendation({
        cropId: 'corn',
        nitrogenReferenceLbAc: 100,
      }),
    ).toBeNull();
  });
});

describe('F-10 sorghum variety and co-op programme', () => {
  test('a named sorghum variety and IP programme are registered', () => {
    expect(varietiesForCrop('sorghum').length).toBeGreaterThan(0);
    expect(varietiesForCrop('sorghum')[0]?.gddToMaturity).toBe(1300);
    expect(specialtyProgrammePremiumCentsPerBu('ip_sorghum')).toBeGreaterThan(
      0,
    );
  });

  test('crops without a programme remain unpriceable by it', () => {
    expect(specialtyProgrammePremiumCentsPerBu('not_a_programme')).toBe(0);
  });
});

describe('F-12 shared pathogen host group for sorghum and small grains', () => {
  test('a preceding wheat raises sorghum pathogen pressure', () => {
    const history = [
      { cropId: 'winter_wheat', yearIndex: 0 },
      { cropId: 'soybean', yearIndex: 1 },
    ] as never;
    const afterWheat = rotationPathogenPressure(history, 'sorghum');
    const afterSoy = rotationPathogenPressure(
      [{ cropId: 'soybean', yearIndex: 1 }] as never,
      'sorghum',
    );
    expect(afterWheat).toBeGreaterThan(0);
    expect(afterSoy).toBe(0);
  });

  test('first-year fields and non-host predecessors stay neutral', () => {
    expect(rotationPathogenPressure([], 'sorghum')).toBe(0);
    expect(
      rotationPathogenPressure(
        [{ cropId: 'pumpkin', yearIndex: 0 }] as never,
        'sorghum',
      ),
    ).toBe(0);
    expect(
      rotationPathogenPressure(
        [{ cropId: 'soybean', yearIndex: 0 }] as never,
        'corn',
      ),
    ).toBe(0);
  });
});
