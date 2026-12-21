/** Calibrated market/finance values from Plan 29 batch 3. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  agAssessmentCentsPerAcre,
  basisLockFeeCentsPerBu,
  bonusDepreciationPct,
  CALIBRATED_FINANCE_SOURCE,
  CALIBRATED_LENDERS,
  CALIBRATED_PROGRAMS,
  CALIBRATED_TAX,
  CONTRACT_FEE_BANDS,
  commercialDenialReason,
  crpRentalCentsPerAcre,
  deferredPayStorageFeeCents,
  eqipCoverCropRateCentsPerAcre,
  FSA_CALIBRATED_REFERENCE_CENTS,
  FSA_CALIBRATED_RULES,
  farmlandValueCentsPerAcre,
  finbinTop20PercentStatus,
  fsaFallbackProduct,
  fsaNetPaymentCents,
  fsaSequestrationCents,
  fsaSignupOpen,
  htaLockFeeCentsPerBu,
  htaRollFeeCentsPerBu,
  htaShortfallCancellationFeeCentsPerBu,
  idalsCoverCropPaymentCents,
  isQualifiedFarmer,
  macrsLifeYears,
  minimumPricePremiumCentsPerBu,
  minimumPriceServiceFeeCentsPerBu,
  prepaidInputCapCents,
  RMA_CROP_PROFILES,
  RMA_DEADLINES,
  rankProgramApplications,
  rmaClaimTimeliness,
  rmaFinalPlantingDay,
  rmaHarvestPriceCentsPerBu,
  rmaPreventedPlantingFactor,
  rmaProducerPremiumCentsPerAcre,
  STORY_COUNTY_LAND,
  section179DeductionCents,
  storyCountyCashRentCentsPerAcre,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { preventedPlantingCentsForCrop } from '../../../src/farmbench/engine/insurance-engine.ts';
import { DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU as wiredRollFee } from '../../../src/farmbench/engine/marketing-contracts.ts';

// @lat: [[unit-engine#Engine unit tests#calibrated finance values (Plan 29 batch 3)]]
describe('calibrated finance values (Plan 29 batch 3)', () => {
  test('contract fees match the HTA/basis/min-price/DP bands and stay brokerage-free', () => {
    expect(CALIBRATED_FINANCE_SOURCE.edition).toBe('2024/2025 & 2025/2026');
    expect(CONTRACT_FEE_BANDS.htaLock).toEqual({
      minCentsPerBu: 2,
      maxCentsPerBu: 4,
    });
    expect(htaLockFeeCentsPerBu()).toBe(3);
    expect(htaRollFeeCentsPerBu()).toBe(4);
    expect(htaShortfallCancellationFeeCentsPerBu()).toBe(12.5);
    expect(basisLockFeeCentsPerBu()).toBe(1);
    expect(minimumPricePremiumCentsPerBu()).toBe(22.5);
    expect(minimumPriceServiceFeeCentsPerBu()).toBe(4);
    expect(deferredPayStorageFeeCents(1000, 3, false)).toBe(15_000);
    expect(deferredPayStorageFeeCents(1000, 3, true)).toBe(0);
    expect(wiredRollFee).toBe(4);
  });

  test('RMA profiles carry prices, APH, premiums, deadlines and 72-hour/Dec-10 rules', () => {
    expect(RMA_CROP_PROFILES.corn.projectedPriceCentsPerBu).toBe(462);
    expect(RMA_CROP_PROFILES.corn.harvestPriceCentsPerBu).toBe(475);
    expect(RMA_CROP_PROFILES.corn.aphBuPerAcre).toBe(205);
    expect(RMA_CROP_PROFILES.soybean.projectedPriceCentsPerBu).toBe(1109);
    expect(RMA_CROP_PROFILES.soybean.aphBuPerAcre).toBe(62);
    expect(rmaProducerPremiumCentsPerAcre('corn', 85)).toBe(2375);
    expect(rmaProducerPremiumCentsPerAcre('soybean', 65)).toBe(265);
    expect(rmaFinalPlantingDay('corn')).toBe(151);
    expect(rmaFinalPlantingDay('soybean')).toBe(166);
    expect(rmaHarvestPriceCentsPerBu('soybean')).toBe(1263);
    expect(RMA_DEADLINES.salesClosingDay).toBe(74);
    expect(RMA_DEADLINES.acreageReportDay).toBe(196);
    expect(RMA_DEADLINES.premiumDueDay).toBe(227);
    expect(RMA_DEADLINES.latePlantingMaxDays).toBe(25);
    expect(RMA_DEADLINES.latePlantingLossPctPerDay).toBe(1);
    expect(rmaClaimTimeliness({ lossDay: 200, reportedDay: 202 }).timely).toBe(
      true,
    );
    expect(rmaClaimTimeliness({ lossDay: 200, reportedDay: 204 }).reason).toBe(
      'late_72_hour_notice',
    );
    expect(rmaClaimTimeliness({ lossDay: 345, reportedDay: 346 }).reason).toBe(
      'after_dec10_hard_cutoff',
    );
    expect(rmaPreventedPlantingFactor('corn')).toBe(0.55);
    expect(rmaPreventedPlantingFactor('soybean')).toBe(0.6);
    expect(preventedPlantingCentsForCrop(10, 50_000, 'soybean')).toBe(300_000);
  });

  test('FSA reference prices, signup window and 5.7% sequestration are calibrated', () => {
    expect(FSA_CALIBRATED_REFERENCE_CENTS).toEqual({
      corn: 442,
      soybean: 1071,
      winter_wheat: 635,
      oats: 240,
    });
    expect(FSA_CALIBRATED_RULES.signupStartDay).toBe(259);
    expect(FSA_CALIBRATED_RULES.signupEndDay).toBe(345);
    expect(fsaSignupOpen(258)).toBe(false);
    expect(fsaSignupOpen(300)).toBe(true);
    expect(fsaSignupOpen(346)).toBe(false);
    expect(fsaSequestrationCents(100_000)).toBe(5700);
    expect(fsaNetPaymentCents(100_000)).toBe(94_300);
    expect(FSA_CALIBRATED_RULES.paymentCapCents).toBe(12_500_000);
    expect(FSA_CALIBRATED_RULES.agiLimitCents).toBe(90_000_000);
    expect(FSA_CALIBRATED_RULES.baseAcreFactorPct).toBe(85);
    expect(FSA_CALIBRATED_RULES.arcRevenueGuaranteePct).toBe(86);
    expect(FSA_CALIBRATED_RULES.arcMaxPaymentPct).toBe(10);
  });

  test('conservation program awards rank by benefit, then by cost', () => {
    expect(
      rankProgramApplications([
        { id: 'A', conservationBenefitScore: 80, costCentsPerAcre: 4000 },
        { id: 'B', conservationBenefitScore: 90, costCentsPerAcre: 4200 },
        { id: 'C', conservationBenefitScore: 80, costCentsPerAcre: 3400 },
      ]),
    ).toEqual(['B', 'C', 'A']);
    expect(() =>
      rankProgramApplications([
        { id: '', conservationBenefitScore: 80, costCentsPerAcre: 4000 },
      ]),
    ).toThrow(RangeError);
  });

  test('EQIP, IDALS and CRP terms carry calibrated rates, caps and lags', () => {
    expect(eqipCoverCropRateCentsPerAcre()).toBe(3800);
    expect(CALIBRATED_PROGRAMS.eqip.contractYears).toBe(3);
    expect(CALIBRATED_PROGRAMS.eqip.aggregateCapCents).toBe(45_000_000);
    expect(CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays).toBe(60);
    expect(CALIBRATED_PROGRAMS.eqip.reimbursementLagMaxDays).toBe(120);
    expect(idalsCoverCropPaymentCents(200)).toBe(400_000);
    expect(crpRentalCentsPerAcre()).toBe(26_750);
    expect(CALIBRATED_PROGRAMS.crp.paymentMonth).toBe(10);
    expect(CALIBRATED_PROGRAMS.crp.annualCapCents).toBe(5_000_000);
    expect(CALIBRATED_PROGRAMS.crp.noCommercialUseWithoutEmergency).toBe(true);
  });

  test('tax elections use the 179 cap/phase-out, bonus, MACRS and prepaid cap', () => {
    expect(CALIBRATED_TAX.section179CapCents).toBe(122_000_000);
    expect(section179DeductionCents(100_000_000)).toBe(100_000_000);
    expect(section179DeductionCents(122_000_000)).toBe(122_000_000);
    expect(section179DeductionCents(305_000_000)).toBe(122_000_000);
    expect(section179DeductionCents(350_000_000)).toBe(77_000_000);
    expect(section179DeductionCents(427_000_000)).toBe(0);
    expect(bonusDepreciationPct(2025)).toBe(40);
    expect(bonusDepreciationPct(2026)).toBe(20);
    expect(bonusDepreciationPct(2024)).toBe(0);
    expect(macrsLifeYears('machinery')).toBe(7);
    expect(macrsLifeYears('grain_bin')).toBe(10);
    expect(prepaidInputCapCents(100_000)).toBe(50_000);
    expect(isQualifiedFarmer(70_000, 100_000)).toBe(true);
    expect(isQualifiedFarmer(60_000, 100_000)).toBe(false);
    expect(agAssessmentCentsPerAcre()).toBe(3700);
  });

  test('lender limits, rates and denial/fallback triggers match the framework', () => {
    expect(CALIBRATED_LENDERS.commercialOperating.minRatePct).toBe(7.75);
    expect(CALIBRATED_LENDERS.commercialOperating.primeSpreadPct).toBe(1);
    expect(CALIBRATED_LENDERS.equipmentTerm.downPaymentPct).toBe(20);
    expect(CALIBRATED_LENDERS.fsaDirectOperating.maxCents).toBe(40_000_000);
    expect(CALIBRATED_LENDERS.fsaDirectOperating.ratePct).toBe(5.375);
    expect(CALIBRATED_LENDERS.fsaDirectOwnership.maxCents).toBe(60_000_000);
    expect(CALIBRATED_LENDERS.fsaDirectOwnership.maxYears).toBe(40);
    expect(CALIBRATED_LENDERS.fsaGuaranteed.maxCents).toBe(255_800_000);
    expect(CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct).toBe(90);
    const healthy = { workingCapitalRatio: 0.2, debtToAsset: 0.5, dscr: 1.5 };
    expect(commercialDenialReason(healthy)).toBeNull();
    expect(
      commercialDenialReason({ ...healthy, workingCapitalRatio: 0.09 }),
    ).toBe('working_capital_below_0_10');
    expect(commercialDenialReason({ ...healthy, debtToAsset: 0.8 })).toBe(
      'debt_to_asset_above_0_70',
    );
    expect(commercialDenialReason({ ...healthy, dscr: 1.1 })).toBe(
      'dscr_below_1_15',
    );
    expect(fsaFallbackProduct(healthy)).toBeNull();
    expect(fsaFallbackProduct({ ...healthy, debtToAsset: 0.8 })).toBe(
      'government_guaranteed',
    );
  });

  test('Story County rent, land value and FINBIN benchmarks are calibrated', () => {
    expect(STORY_COUNTY_LAND.cashRentCentsPerAcre.overall).toBe(27_000);
    expect(storyCountyCashRentCentsPerAcre(86)).toBe(33_000);
    expect(storyCountyCashRentCentsPerAcre(75)).toBe(28_500);
    expect(storyCountyCashRentCentsPerAcre(60)).toBe(24_500);
    expect(farmlandValueCentsPerAcre()).toBe(1_215_000);
    expect(
      finbinTop20PercentStatus({
        netFarmIncomeCentsPerAcre: 15_000,
        operatingMarginPct: 25,
        assetTurnoverPct: 30,
        termDebtCoverage: 1.6,
      }),
    ).toEqual({ meets: true, gaps: [] });
    expect(
      finbinTop20PercentStatus({
        netFarmIncomeCentsPerAcre: 10_000,
        operatingMarginPct: 15,
        assetTurnoverPct: 20,
        termDebtCoverage: 1.2,
      }).gaps,
    ).toHaveLength(4);
  });
});

expectTypeOf(rmaProducerPremiumCentsPerAcre).not.toBeAny();
expectTypeOf(section179DeductionCents).not.toBeAny();
expectTypeOf(finbinTop20PercentStatus).not.toBeAny();
