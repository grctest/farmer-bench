/** Calibrated livestock, dairy, apiary, disease and machinery values (Plan 29 batch 5). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  ANTIBIOTIC_WITHDRAWAL_DAYS,
  APIARY_BLOOM_CALENDAR,
  apiaryWinterSurvivors,
  axleLimitLb,
  butterfatPriceAdjustmentCentsPerCwt,
  CALIBRATED_APIARY,
  CALIBRATED_DAIRY,
  CALIBRATED_DISEASE_RESPONSE,
  CALIBRATED_MACHINERY,
  dairyDryOffDue,
  dryingFuelGalPerBuPerPoint,
  feedForGainKg,
  injectableWithdrawalDays,
  loadedWageCentsPerHour,
  manureForDays,
  medicatedFeedWithdrawalDays,
  milkDiscardHours,
  normalizeCalibratedSpeciesId,
  normalizeLivestockSpeciesId,
  proteinPriceAdjustmentCentsPerCwt,
  SPECIES_LIFECYCLE_BASELINES,
  sccPriceAdjustmentCentsPerCwt,
  springFrostRestrictionsActive,
  surplusHoneyRevenueCentsPerHive,
  survivorsAfterDays,
  woodLactationYieldLbPerDay,
} from '../../../src/farmbench/engine/calibrated-livestock.ts';

// @lat: [[unit-engine#Engine unit tests#calibrated livestock and machinery (Plan 29 batch 5)]]
describe('calibrated livestock and machinery (Plan 29 batch 5)', () => {
  test('species baselines carry lifecycles, FCR, mortality and manure rates', () => {
    expect(SPECIES_LIFECYCLE_BASELINES.broiler).toEqual({
      daysToMarket: 63,
      feedConversionRatio: 1.8,
      dailyMortalityRate: 0.0007,
      manureKgPerHeadPerDay: 0.03,
    });
    expect(SPECIES_LIFECYCLE_BASELINES.swine_finish.feedConversionRatio).toBe(
      3,
    );
    expect(SPECIES_LIFECYCLE_BASELINES.beef_feedlot.feedConversionRatio).toBe(
      6,
    );
    expect(SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.feedConversionRatio).toBe(
      6,
    );
    expect(SPECIES_LIFECYCLE_BASELINES.layer.feedConversionRatio).toBe(2.2);
    expect(SPECIES_LIFECYCLE_BASELINES.sheep.feedConversionRatio).toBe(5);
    expect(feedForGainKg('broiler', 1)).toBe(1.8);
    expect(feedForGainKg('swine_finish', 100)).toBe(300);
    expect(survivorsAfterDays('broiler', 1000, 0)).toBe(1000);
    expect(survivorsAfterDays('broiler', 1000, 63)).toBeLessThan(1000);
    expect(manureForDays('swine_finish', 100, 30)).toBe(4500);
  });

  test('Wood lactation peaks inside days 50-60 with the calibrated RHA window', () => {
    expect(CALIBRATED_DAIRY.lactationDays).toBe(305);
    expect(CALIBRATED_DAIRY.dryPeriodDays).toBe(60);
    expect(CALIBRATED_DAIRY.peakYieldLbPerDay).toEqual({ min: 85, max: 100 });
    expect(woodLactationYieldLbPerDay(0, 92)).toBe(0);
    expect(woodLactationYieldLbPerDay(306, 92)).toBe(0);
    const peak = woodLactationYieldLbPerDay(57, 92);
    expect(peak).toBeCloseTo(92, 3);
    expect(woodLactationYieldLbPerDay(30, 92)).toBeLessThan(peak);
    expect(woodLactationYieldLbPerDay(200, 92)).toBeLessThan(peak);
    let peakDay = 1;
    for (let day = 2; day <= 305; day += 1) {
      if (
        woodLactationYieldLbPerDay(day, 92) >
        woodLactationYieldLbPerDay(peakDay, 92)
      ) {
        peakDay = day;
      }
    }
    expect(peakDay).toBeGreaterThanOrEqual(50);
    expect(peakDay).toBeLessThanOrEqual(60);
    expect(dairyDryOffDue(244)).toBe(false);
    expect(dairyDryOffDue(245)).toBe(true);
  });

  test('component pricing and SCC gates match the plan bands', () => {
    expect(CALIBRATED_DAIRY.classIiiBaseCentsPerCwt).toEqual({
      min: 1750,
      max: 1950,
    });
    expect(proteinPriceAdjustmentCentsPerCwt(3.1)).toBe(0);
    expect(proteinPriceAdjustmentCentsPerCwt(3.2)).toBe(21);
    expect(butterfatPriceAdjustmentCentsPerCwt(3.8)).toBe(0);
    expect(butterfatPriceAdjustmentCentsPerCwt(3.7)).toBe(-24);
    expect(
      sccPriceAdjustmentCentsPerCwt({
        somaticCellsPerMl: 90_000,
        antibioticScreenPositive: false,
      }),
    ).toEqual({ adjustmentCentsPerCwt: 40, rejected: false });
    expect(
      sccPriceAdjustmentCentsPerCwt({
        somaticCellsPerMl: 400_000,
        antibioticScreenPositive: false,
      }),
    ).toEqual({ adjustmentCentsPerCwt: -75, rejected: false });
    expect(
      sccPriceAdjustmentCentsPerCwt({
        somaticCellsPerMl: 800_000,
        antibioticScreenPositive: false,
      }).rejected,
    ).toBe(true);
    expect(
      sccPriceAdjustmentCentsPerCwt({
        somaticCellsPerMl: 50_000,
        antibioticScreenPositive: true,
      }).rejected,
    ).toBe(true);
  });

  test('bloom calendar and apiary economics are calibrated', () => {
    expect(APIARY_BLOOM_CALENDAR).toHaveLength(4);
    expect(APIARY_BLOOM_CALENDAR[0]).toMatchObject({
      forage: 'dandelion',
      startMonth: 4,
      startDay: 15,
      endMonth: 5,
      endDay: 20,
    });
    expect(CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear).toEqual({
      min: 55,
      max: 75,
    });
    expect(CALIBRATED_APIARY.winterReserveLbPerHive).toBe(60);
    expect(surplusHoneyRevenueCentsPerHive('local')).toBe(65 * 500);
    expect(surplusHoneyRevenueCentsPerHive('bulk')).toBe(65 * 220);
    expect(CALIBRATED_APIARY.varroaTreatmentCentsPerHive).toBe(800);
    expect(CALIBRATED_APIARY.varroaEfficacyPct).toEqual({ min: 80, max: 95 });
    expect(CALIBRATED_APIARY.varroaWithdrawalDays).toBe(56);
    expect(apiaryWinterSurvivors(100)).toBe(70);
    expect(CALIBRATED_APIARY.queenReplacementCents).toBe(4500);
    expect(CALIBRATED_APIARY.pollinationContractCentsPerHive).toEqual({
      min: 6500,
      max: 9000,
    });
  });

  test('reportable-disease rules and withdrawal clocks are calibrated', () => {
    expect(CALIBRATED_DISEASE_RESPONSE.asfSwine).toEqual({
      standstillMiles: 3,
      traceBackLockDays: 30,
    });
    expect(CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays).toBe(14);
    expect(CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles).toBe(6.2);
    expect(ANTIBIOTIC_WITHDRAWAL_DAYS.injectableMinDays).toBe(18);
    expect(ANTIBIOTIC_WITHDRAWAL_DAYS.injectableMaxDays).toBe(28);
    expect(ANTIBIOTIC_WITHDRAWAL_DAYS.medicatedFeedMinDays).toBe(5);
    expect(ANTIBIOTIC_WITHDRAWAL_DAYS.medicatedFeedMaxDays).toBe(7);
    expect(injectableWithdrawalDays()).toBe(23);
    expect(medicatedFeedWithdrawalDays()).toBe(6);
    expect(milkDiscardHours()).toBe(84);
  });

  test('swine nursery and sow roles keep distinct species ids', () => {
    const nursery = normalizeLivestockSpeciesId('nursery');
    const sow = normalizeLivestockSpeciesId('sow');
    expect(nursery).toBe('swine_nursery');
    expect(sow).toBe('swine_sow');
    expect(nursery).not.toBe(sow);
    expect(nursery).not.toBe('swine');
    expect(sow).not.toBe('swine');
    expect(normalizeCalibratedSpeciesId('nursery')).toBeDefined();
    expect(normalizeCalibratedSpeciesId('sow')).toBeDefined();
  });

  test('machinery, labor, bin and transport values are calibrated', () => {
    expect(CALIBRATED_MACHINERY.averageWageCentsPerHour).toBe(1910);
    expect(CALIBRATED_MACHINERY.benefitsLoadingPct).toEqual({
      min: 12,
      max: 15,
    });
    expect(loadedWageCentsPerHour()).toBe(Math.round(1910 * 1.135));
    expect(dryingFuelGalPerBuPerPoint()).toBe(0.02);
    expect(CALIBRATED_MACHINERY.grossVehicleWeightLb).toBe(80_000);
    expect(springFrostRestrictionsActive(3)).toBe(true);
    expect(springFrostRestrictionsActive(6)).toBe(false);
    expect(axleLimitLb(3)).toBe(15_000);
    expect(axleLimitLb(6)).toBeNull();
    expect(CALIBRATED_MACHINERY.farmCdlExemptionAirMiles).toBe(150);
    expect(CALIBRATED_MACHINERY.binCapitalCostCentsPerBu).toEqual({
      min: 400,
      max: 550,
    });
  });
});

expectTypeOf(woodLactationYieldLbPerDay).not.toBeAny();
expectTypeOf(sccPriceAdjustmentCentsPerCwt).not.toBeAny();
