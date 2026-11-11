/** Soybean/cover N credits and corn-on-corn uplift. */
import { describe, expect, test } from 'bun:test';
import {
  applyCropNutrientUptake,
  barleyProteinPctFromNitrogen,
  nitrogenFruitSetFactor,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import { maltingBarleyQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  CORN_ON_CORN_N_UPLIFT_LB_AC,
  COVER_CROP_NITROGEN_CREDIT_LB_AC,
  cornMRTNNitrogenBand,
  cornNitrogenRecommendation,
  rotationNitrogenCredits,
  SOYBEAN_NITROGEN_CREDIT_LB_AC,
} from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  applyNutrients,
  createSoil,
} from '../../../src/farmbench/engine/soil.ts';

describe('soybean/cover N credits and corn-on-corn uplift', () => {
  test('plan-table credits match the rotation budget', () => {
    expect(SOYBEAN_NITROGEN_CREDIT_LB_AC).toBe(23);
    expect(COVER_CROP_NITROGEN_CREDIT_LB_AC).toBe(38);
    expect(CORN_ON_CORN_N_UPLIFT_LB_AC).toBe(50);
  });

  test('rotation credits separate residue from cover', () => {
    expect(rotationNitrogenCredits({}).totalLbNPerAcre).toBe(0);
    expect(
      rotationNitrogenCredits({ lastCropId: 'soybean' }).residueLbNPerAcre,
    ).toBe(23);
    expect(
      rotationNitrogenCredits({ coverCropId: 'cover_mix' }).coverLbNPerAcre,
    ).toBe(38);
    const both = rotationNitrogenCredits({
      lastCropId: 'soybean',
      coverCropId: 'cover_mix',
    });
    expect(both.totalLbNPerAcre).toBe(61);
    expect(both.kinds).toEqual(['residue_one_time']);
  });

  test('corn-after-soy and corn-after-corn bands stay distinct', () => {
    const afterSoy = cornMRTNNitrogenBand('soybean');
    const afterCorn = cornMRTNNitrogenBand('corn');
    expect(afterSoy).toMatchObject({
      minimumRateLbNPerAcre: 140,
      maximumRateLbNPerAcre: 150,
    });
    expect(afterCorn).toMatchObject({
      minimumRateLbNPerAcre: 190,
      maximumRateLbNPerAcre: 200,
    });
  });

  test('recommendation nets credits and flags the uplift', () => {
    const afterSoy = cornNitrogenRecommendation({ previousCropId: 'soybean' });
    expect(afterSoy?.creditLbNPerAcre).toBe(23);
    expect(afterSoy?.recommendedLbNPerAcre).toBeCloseTo(122);
    expect(afterSoy?.cornOnCornUpliftApplied).toBe(false);
    const afterCorn = cornNitrogenRecommendation({ previousCropId: 'corn' });
    expect(afterCorn?.cornOnCornUpliftApplied).toBe(true);
    expect(afterCorn?.recommendedLbNPerAcre).toBeCloseTo(195);
    const withCover = cornNitrogenRecommendation({
      previousCropId: 'soybean',
      coverCropId: 'cover_mix',
    });
    expect(withCover?.creditLbNPerAcre).toBe(61);
    expect(withCover?.recommendedLbNPerAcre).toBeCloseTo(84);
    expect(cornNitrogenRecommendation({ previousCropId: 'wheat' })).toBeNull();
  });
});

describe('N-to-protein link for malting barley', () => {
  test('restrained N holds the malting band; excess blows it', () => {
    const restrained = barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 40 });
    expect(restrained).toBeGreaterThanOrEqual(9);
    expect(restrained).toBeLessThanOrEqual(12.5);
    const excess = barleyProteinPctFromNitrogen({
      nitrogenRateLbAc: 200,
      nitrogenTiming: 'top_dress',
    });
    expect(excess).toBeGreaterThan(12.5);
    const accepted = maltingBarleyQuality({
      proteinPct: restrained,
      moisturePct: 12,
      germinationPct: 97,
      cumulativeQuality: 0.9,
    });
    expect(accepted.accepted).toBe(true);
    expect(accepted.grade).toBe('malting');
    const docked = maltingBarleyQuality({
      proteinPct: excess,
      moisturePct: 12,
      germinationPct: 97,
      cumulativeQuality: 0.9,
    });
    expect(docked.accepted).toBe(false);
    expect(docked.grade).toBe('feed');
  });

  test('late N pushes protein harder than base N', () => {
    const base = barleyProteinPctFromNitrogen({
      nitrogenRateLbAc: 100,
      nitrogenTiming: 'pre_plant',
    });
    const late = barleyProteinPctFromNitrogen({
      nitrogenRateLbAc: 100,
      nitrogenTiming: 'top_dress',
    });
    expect(late).toBeGreaterThan(base);
  });
});

describe('N-to-fruit-set link for pumpkins and dry beans', () => {
  test('excess N cuts fruit set instead of only changing quality', () => {
    expect(nitrogenFruitSetFactor('pumpkin', 100, 100)).toBe(1);
    const excess = nitrogenFruitSetFactor('pumpkin', 200, 100);
    expect(excess).toBeLessThan(1);
    expect(excess).toBeGreaterThanOrEqual(0.5);
    expect(nitrogenFruitSetFactor('dry_bean', 200, 100)).toBeLessThan(1);
    expect(nitrogenFruitSetFactor('corn', 400, 100)).toBe(1);
  });

  test('pumpkin uptake quality falls when N is overfed', () => {
    const stand = createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      gddTarget: 1_200,
      plantingDay: 140,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 20,
      yieldUnit: 't',
    });
    const base = {
      ...createSoil('loam'),
      phosphorusKgHa: 500,
      potassiumKgHa: 800,
    };
    const lean = applyCropNutrientUptake(base, stand, 50);
    const overfed = applyCropNutrientUptake(
      applyNutrients(base, { nitrogenKgHa: 500 }),
      stand,
      50,
    );
    expect(overfed.nutrientQuality).toBeLessThan(lean.nutrientQuality);
  });
});
