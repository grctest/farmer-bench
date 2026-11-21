/** Soybean/cover N credits and corn-on-corn uplift. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  applyCropNutrientUptake,
  barleyProteinPctFromNitrogen,
  nitrogenFruitSetFactor,
} from '../../../src/farmbench/engine/crop-nutrients.ts';
import { maltingBarleyQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  ALFALFA_NITROGEN_CREDIT_BANDS,
  CALIBRATED_AGRONOMY_EDITION,
  CEREAL_RYE_IMMOBILIZATION,
  CORN_MRTN_BANDS,
  CORN_ON_CORN_N_UPLIFT_LB_AC,
  COVER_CROP_NITROGEN_CREDIT_LB_AC,
  cerealRyeImmobilizationPenaltyLbAc,
  cornMRTNNitrogenBand,
  cornNitrogenRecommendation,
  rotationNitrogenCredits,
  SOYBEAN_NITROGEN_CREDIT_BAND,
  SOYBEAN_NITROGEN_CREDIT_LB_AC,
} from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  applyNutrients,
  createSoil,
} from '../../../src/farmbench/engine/soil.ts';

// @lat: [[unit-engine#Engine unit tests#soybean/cover N credits and corn-on-corn uplift]]
describe('soybean/cover N credits and corn-on-corn uplift', () => {
  test('plan-table credits match the rotation budget', () => {
    expect(SOYBEAN_NITROGEN_CREDIT_LB_AC).toBe(40);
    expect(COVER_CROP_NITROGEN_CREDIT_LB_AC).toBe(38);
    expect(CORN_ON_CORN_N_UPLIFT_LB_AC).toBe(54);
  });

  test('rotation credits separate residue from cover', () => {
    expect(rotationNitrogenCredits({}).totalLbNPerAcre).toBe(0);
    expect(
      rotationNitrogenCredits({ lastCropId: 'soybean' }).residueLbNPerAcre,
    ).toBe(40);
    expect(
      rotationNitrogenCredits({ coverCropId: 'cover_mix' }).coverLbNPerAcre,
    ).toBe(38);
    const both = rotationNitrogenCredits({
      lastCropId: 'soybean',
      coverCropId: 'cover_mix',
    });
    expect(both.totalLbNPerAcre).toBe(78);
    expect(both.kinds).toEqual(['residue_one_time']);
  });

  test('corn-after-soy and corn-after-corn bands stay distinct', () => {
    const afterSoy = cornMRTNNitrogenBand('soybean');
    const afterCorn = cornMRTNNitrogenBand('corn');
    expect(afterSoy).toMatchObject({
      minimumRateLbNPerAcre: 135,
      maximumRateLbNPerAcre: 160,
      mrtnRateLbNPerAcre: 148,
    });
    expect(afterCorn).toMatchObject({
      minimumRateLbNPerAcre: 185,
      maximumRateLbNPerAcre: 218,
      mrtnRateLbNPerAcre: 202,
    });
  });

  test('recommendation nets credits and flags the uplift', () => {
    const afterSoy = cornNitrogenRecommendation({ previousCropId: 'soybean' });
    expect(afterSoy?.creditLbNPerAcre).toBe(40);
    // The soybean credit is embedded in the 148 lb MRTN, never re-subtracted.
    expect(afterSoy?.embeddedSoybeanCreditLbNPerAcre).toBe(40);
    expect(afterSoy?.appliedCreditLbNPerAcre).toBe(0);
    expect(afterSoy?.recommendedLbNPerAcre).toBeCloseTo(147.5);
    expect(afterSoy?.cornOnCornUpliftApplied).toBe(false);
    expect(afterSoy?.creditKinds).toEqual(['residue_one_time']);
    expect(afterSoy?.fallAdjustedLbNPerAcre).toBeNull();
    const afterCorn = cornNitrogenRecommendation({ previousCropId: 'corn' });
    expect(afterCorn?.cornOnCornUpliftApplied).toBe(true);
    expect(afterCorn?.recommendedLbNPerAcre).toBeCloseTo(201.5);
    const withCover = cornNitrogenRecommendation({
      previousCropId: 'soybean',
      coverCropId: 'cover_mix',
    });
    expect(withCover?.creditLbNPerAcre).toBe(78);
    expect(withCover?.appliedCreditLbNPerAcre).toBe(38);
    expect(withCover?.recommendedLbNPerAcre).toBeCloseTo(109.5);
    expect(cornNitrogenRecommendation({ previousCropId: 'wheat' })).toBeNull();
  });

  test('manure, organic-matter and nitrate credits stack on the band', () => {
    const stacked = cornNitrogenRecommendation({
      previousCropId: 'soybean',
      manureLbNPerAcre: 40,
      organicMatterPct: 5,
      soilNitrateLbNPerAcre: 12,
    });
    // 40 residue + 40 manure + 30 OM ((5-3)*15) + 12 nitrate = 122;
    // the embedded 40 lb soybean credit leaves 82 lb actually netted.
    expect(stacked?.manureLbNPerAcre).toBe(40);
    expect(stacked?.organicMatterLbNPerAcre).toBe(30);
    expect(stacked?.soilNitrateLbNPerAcre).toBe(12);
    expect(stacked?.creditLbNPerAcre).toBe(122);
    expect(stacked?.embeddedSoybeanCreditLbNPerAcre).toBe(40);
    expect(stacked?.appliedCreditLbNPerAcre).toBe(82);
    expect(stacked?.creditKinds).toEqual(['residue_one_time', 'soil_pool']);
    expect(stacked?.recommendedLbNPerAcre).toBeCloseTo(65.5);
  });

  test('organic-matter credit floors at the 3% baseline and caps', () => {
    expect(
      cornNitrogenRecommendation({
        previousCropId: 'corn',
        organicMatterPct: 2,
      })?.organicMatterLbNPerAcre,
    ).toBe(0);
    expect(
      cornNitrogenRecommendation({
        previousCropId: 'corn',
        organicMatterPct: 10,
      })?.organicMatterLbNPerAcre,
    ).toBe(45);
  });

  test('alfalfa rotation rides the legume-base band with the stand credit', () => {
    const good = cornNitrogenRecommendation({
      previousCropId: 'alfalfa',
      alfalfaStandQuality: 'good',
    });
    expect(good?.bandMinimumLbNPerAcre).toBe(135);
    expect(good?.bandMaximumLbNPerAcre).toBe(160);
    expect(good?.legumeLbNPerAcre).toBe(120);
    expect(good?.recommendedLbNPerAcre).toBeCloseTo(27.5);
    const fair = cornNitrogenRecommendation({ previousCropId: 'alfalfa' });
    expect(fair?.legumeLbNPerAcre).toBe(60);
    expect(fair?.recommendedLbNPerAcre).toBeCloseTo(87.5);
    const secondYear = cornNitrogenRecommendation({
      previousCropId: 'alfalfa',
      alfalfaStandQuality: 'second_year',
    });
    expect(secondYear?.legumeLbNPerAcre).toBe(30);
    expect(secondYear?.recommendedLbNPerAcre).toBeCloseTo(117.5);
    const beans = cornNitrogenRecommendation({ previousCropId: 'dry_bean' });
    expect(beans).toBeNull();
  });

  test('calibrated MRTN bands and credit bands carry source, range and no-double-count rule', () => {
    expect(CALIBRATED_AGRONOMY_EDITION).toContain('CROP 3073');
    expect(CORN_MRTN_BANDS.soybean).toEqual({
      minimumRateLbNPerAcre: 135,
      maximumRateLbNPerAcre: 160,
      mrtnRateLbNPerAcre: 148,
    });
    expect(CORN_MRTN_BANDS.corn).toEqual({
      minimumRateLbNPerAcre: 185,
      maximumRateLbNPerAcre: 218,
      mrtnRateLbNPerAcre: 202,
    });
    expect(SOYBEAN_NITROGEN_CREDIT_BAND).toEqual({
      minimumLbNPerAcre: 30,
      maximumLbNPerAcre: 50,
      embeddedInCornAfterSoybeanMrtn: true,
    });
    expect(ALFALFA_NITROGEN_CREDIT_BANDS.good).toEqual({
      minimumLbNPerAcre: 100,
      maximumLbNPerAcre: 140,
    });
    expect(ALFALFA_NITROGEN_CREDIT_BANDS.fair).toEqual({
      minimumLbNPerAcre: 60,
      maximumLbNPerAcre: 90,
    });
    expect(ALFALFA_NITROGEN_CREDIT_BANDS.second_year.minimumLbNPerAcre).toBe(
      30,
    );
  });

  test('late-terminated cereal rye immobilizes N and grosses up the recommendation', () => {
    expect(CEREAL_RYE_IMMOBILIZATION.terminationGapDays).toBe(10);
    expect(cerealRyeImmobilizationPenaltyLbAc(3)).toBe(30);
    expect(cerealRyeImmobilizationPenaltyLbAc(10)).toBe(0);
    expect(cerealRyeImmobilizationPenaltyLbAc(21)).toBe(0);
    const late = cornNitrogenRecommendation({
      previousCropId: 'corn',
      coverCropId: 'cereal_rye',
      coverTerminationDaysBeforePlanting: 4,
    });
    expect(late?.cerealRyeImmobilizationLbNPerAcre).toBe(30);
    expect(late?.recommendedLbNPerAcre).toBeCloseTo(231.5);
    const early = cornNitrogenRecommendation({
      previousCropId: 'corn',
      coverCropId: 'cereal_rye',
      coverTerminationDaysBeforePlanting: 14,
    });
    expect(early?.cerealRyeImmobilizationLbNPerAcre).toBe(0);
    expect(early?.recommendedLbNPerAcre).toBeCloseTo(201.5);
  });

  test('fall-N gating blocks warm fall anhydrous and grosses up wet-spring loss', () => {
    const gated = cornNitrogenRecommendation({
      previousCropId: 'corn',
      fallPlan: {
        form: 'anhydrous',
        rateLbNPerAcre: 150,
        applicationDay: 280,
        soilTempC: 12,
        inhibitorUsed: false,
        springPrecipMm: 300,
      },
    });
    expect(gated?.fallAssessment?.allowed).toBe(false);
    expect(gated?.fallAssessment?.retentionFactor).toBeLessThan(1);
    expect(gated?.fallAdjustedLbNPerAcre).toBeGreaterThan(
      gated?.recommendedLbNPerAcre ?? 0,
    );
    expect(
      gated?.warnings.some((warning) => warning.startsWith('fall_n_gated')),
    ).toBe(true);
    const clean = cornNitrogenRecommendation({
      previousCropId: 'corn',
      fallPlan: {
        form: 'anhydrous',
        rateLbNPerAcre: 150,
        applicationDay: 300,
        soilTempC: 6,
        inhibitorUsed: true,
        springPrecipMm: 0,
      },
    });
    expect(clean?.fallAssessment?.allowed).toBe(true);
  });

  test('rescue timing, price ratio and P/K/lime ride alongside the rate', () => {
    const full = cornNitrogenRecommendation({
      previousCropId: 'soybean',
      rescue: { deficiencySeverity: 0.4, daysBeforeFlowering: 10 },
      priceCheck: { nitrogenPriceCentsPerLb: 45, cornPriceCentsPerBu: 450 },
      pkLime: { soilTestPpm: 18, soilPh: 6.1 },
    });
    expect(full?.rescueFactor).toBeLessThan(1);
    expect(full?.priceRatio?.withinPublishedRange).toBe(true);
    expect(full?.priceRatio?.ratio).toBeCloseTo(0.1);
    expect(full?.pkLime?.phosphorus.recommendation).toBe('deferred');
    expect(full?.pkLime?.soilPh).toBe(6.1);
    const rich = cornNitrogenRecommendation({
      previousCropId: 'soybean',
      priceCheck: { nitrogenPriceCentsPerLb: 90, cornPriceCentsPerBu: 450 },
    });
    expect(rich?.priceRatio?.withinPublishedRange).toBe(false);
    expect(
      rich?.warnings.some((warning) => warning.includes('price ratio')),
    ).toBe(true);
  });

  test('negative credit inputs are rejected', () => {
    expect(() =>
      cornNitrogenRecommendation({
        previousCropId: 'corn',
        manureLbNPerAcre: -5,
      }),
    ).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#N-to-protein link for malting barley]]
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

// @lat: [[unit-engine#Engine unit tests#N-to-fruit-set link for pumpkins and dry beans]]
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

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CORN_ON_CORN_N_UPLIFT_LB_AC).not.toBeAny();
expectTypeOf(COVER_CROP_NITROGEN_CREDIT_LB_AC).not.toBeAny();
expectTypeOf(SOYBEAN_NITROGEN_CREDIT_LB_AC).not.toBeAny();
expectTypeOf(applyCropNutrientUptake).not.toBeAny();
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(barleyProteinPctFromNitrogen).not.toBeAny();
expectTypeOf(cornMRTNNitrogenBand).not.toBeAny();
expectTypeOf(cornNitrogenRecommendation).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(maltingBarleyQuality).not.toBeAny();
expectTypeOf(nitrogenFruitSetFactor).not.toBeAny();
expectTypeOf(rotationNitrogenCredits).not.toBeAny();
