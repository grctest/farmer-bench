import { describe, expect, test } from 'bun:test';
import alfalfa from '../src/farmbench/catalog/data/crops/alfalfa.json';
import corn from '../src/farmbench/catalog/data/crops/corn.json';
import cornEarly from '../src/farmbench/catalog/data/crops/corn_early.json';
import coverMix from '../src/farmbench/catalog/data/crops/cover_mix.json';
import dryBean from '../src/farmbench/catalog/data/crops/dry_bean.json';
import pumpkin from '../src/farmbench/catalog/data/crops/pumpkin.json';
import {
  alfalfaStandAgeFactor,
  MALTING_PROTEIN_BAND_PCT,
  potatoCureOutcome,
} from '../src/farmbench/engine/crop-quality.ts';
import {
  FINAL_PLANTING_DAYS,
  PLANTING_SLOPES,
} from '../src/farmbench/engine/timing-curves.ts';
import {
  etDeficitYieldFactor,
  kyForCropStage,
  WATER_STRESS_KY,
  waterStressStageFor,
} from '../src/farmbench/engine/yield.ts';

// @lat: [[unit-root#Top-level tests#published-constants]]
describe('T11-04 one authority per published numeric contract', () => {
  test('alfalfa stand age decays 8%/year to a 0.65 floor', () => {
    expect(alfalfaStandAgeFactor(1)).toBe(1);
    expect(alfalfaStandAgeFactor(2)).toBeCloseTo(0.92, 10);
    expect(alfalfaStandAgeFactor(3)).toBeCloseTo(0.84, 10);
    expect(alfalfaStandAgeFactor(6)).toBe(0.65);
    expect(alfalfaStandAgeFactor(12)).toBe(0.65);
  });

  test('cover-mix and corn-early keep their published GDD delta bands', () => {
    expect(coverMix.gdd.base_c).toBe(0);
    expect(cornEarly.gdd.base_c).toBe(corn.gdd.base_c);
    expect(cornEarly.gdd.to_maturity_c_days).toBe(
      corn.gdd.to_maturity_c_days - 175,
    );
    expect(PLANTING_SLOPES.cover_mix.minSoilTempC).toBe(4);
    expect(PLANTING_SLOPES.corn_early.minSoilTempC).toBe(cornEarly.gdd.base_c);
  });

  test('pumpkin keeps the 12 C soil-temperature gate', () => {
    expect(PLANTING_SLOPES.pumpkin.minSoilTempC).toBe(12);
  });

  test('potato cure and malting bands keep their published values', () => {
    expect(MALTING_PROTEIN_BAND_PCT).toEqual({ min: 9, max: 12.5 });
    const cure = potatoCureOutcome({
      soilTempC: 14,
      daysDelayed: 0,
      blightPressure: 0.1,
      cumulativeQuality: 0.9,
    });
    expect(cure.curingDays).toBe(14);
    expect(cure.storability).toBeGreaterThanOrEqual(0.45);
    expect(cure.storability).toBeLessThanOrEqual(0.95);
    expect(cure.storageLossPctPer30Days).toBeGreaterThanOrEqual(1);
    expect(cure.storageLossPctPer30Days).toBeLessThanOrEqual(12);
  });

  test('dry-bean Ky uses the catalog pod set key', () => {
    expect(dryBean.water_sensitivity_peak).toBe('pod set');
    expect(WATER_STRESS_KY.dry_bean['pod set']).toBe(1.15);
    expect(waterStressStageFor('dry_bean', 'grain_fill')).toBe('pod set');
    expect(kyForCropStage('dry_bean', 'pod set')).toBe(1.15);
    expect(
      etDeficitYieldFactor('dry_bean', 60, 100, 'grain_fill'),
    ).toBeLessThan(1);
  });

  test('alfalfa catalog price and non-RMA deadline stay on one authority', () => {
    expect(alfalfa.base_price?.amount_cents).toBe(15_000);
    expect(FINAL_PLANTING_DAYS['alfalfa']).toBe(250);
    expect(FINAL_PLANTING_DAYS['cover_mix']).toBe(278);
    expect(pumpkin.gdd.base_c).toBe(10);
  });
});
