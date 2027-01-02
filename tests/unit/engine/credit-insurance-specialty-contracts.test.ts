/** Credit products, non-crop insurance, specialty contracts and seed intellectual-property terms. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { COMPLIANCE_FILING_REQUIREMENTS } from '../../../src/farmbench/engine/compliance-system.ts';
import {
  applyRatingEvent,
  creditDecision,
  creditProcessingLagDays,
  creditProductAvailable,
  creditRatePct,
  creditRateSpreadPct,
  EMERGENCY_MICRO_LOAN_CAP_CENTS,
  emergencyMicroLoanDrawCents,
  emergencyMicroLoanInterestCents,
  isCreditProduct,
  ratingFromSignals,
  requiresCommercialDenial,
  requiresRatingB,
} from '../../../src/farmbench/engine/credit.ts';
import {
  coverageVoidForFilings,
  insuranceAppealDecision,
  RMA_INSURANCE_DEADLINES,
  recordedCropLossDay,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  assetCovered,
  claimNoticeMet,
  claimPayoutCents,
  coinsurancePayoutCents,
  coinsurancePenaltyFactor,
  deductiblePayoutCents,
  nonCropPolicyStatus,
  nonCropPremiumCents,
  policyActive,
  renewalPremiumCents,
  underwriterInspection,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  cleanoutComplete,
  cleanoutHoursRequired,
  contaminationDowngrade,
  contractSettlementCents,
  failedLotPriceCents,
  identityPreservedSettlementCents,
  ipPremiumCents,
  isolationDistanceMet,
  maltingBarleySettlementCents,
  offTypeToleranceMet,
  plantingBlocked,
  refugeComplianceMet,
  seedOrderCancellationFeeCents,
  stewardshipAudit,
} from '../../../src/farmbench/engine/specialty-contracts.ts';

// @lat: [[unit-engine#Engine unit tests#credit products]]
const catalog = await loadCatalogBundle();

describe('credit products', () => {
  test('unknown credit products are rejected before underwriting', () => {
    expect(isCreditProduct('operating_line')).toBe(true);
    expect(isCreditProduct('supplier_credit')).toBe(true);
    expect(isCreditProduct('made_up')).toBe(false);
    expect(() => creditDecision('A', 100_000, 'made_up')).toThrow(
      'unsupported credit product: made_up',
    );
  });

  test('a rating-C farm reaches the cheaper product only after a documented denial and lag', () => {
    const bare = creditDecision('C', 100_000, 'government_direct');
    expect(bare.approved).toBe(false);
    expect(bare.reason).toBe('COMMERCIAL_DENIAL_REQUIRED');
    expect(bare.product).toBe('government_guaranteed');

    const withDenial = creditDecision('C', 100_000, 'government_direct', {
      commercialDenialOnRecord: true,
    });
    expect(withDenial.approved).toBe(false);
    expect(withDenial.reason).toBe('FILING_REQUIRED');

    const complete = creditDecision('C', 100_000, 'government_direct', {
      commercialDenialOnRecord: true,
      cashFlowProjectionFiled: true,
      farmPlanFiled: true,
    });
    expect(complete.approved).toBe(true);
    expect(complete.product).toBe('government_direct');
    expect(complete.lagDays).toBe(60);

    const betterRated = creditDecision('A', 100_000, 'government_direct', {
      commercialDenialOnRecord: true,
      cashFlowProjectionFiled: true,
      farmPlanFiled: true,
    });
    expect(betterRated.lagDays).toBe(30);
    expect(betterRated.lagDays).toBeLessThan(complete.lagDays);
  });

  test('product gates are published and checkable before underwriting', () => {
    expect(requiresCommercialDenial('government_direct')).toBe(true);
    expect(requiresCommercialDenial('operating_line')).toBe(false);
    expect(requiresRatingB('equipment_term')).toBe(true);
    expect(requiresRatingB('storage_facility')).toBe(false);

    expect(creditProductAvailable('government_direct', 'C')).toMatchObject({
      available: false,
      reason: 'COMMERCIAL_DENIAL_REQUIRED',
    });
    expect(
      creditProductAvailable('government_direct', 'C', {
        commercialDenialOnRecord: true,
        cashFlowProjectionFiled: true,
        farmPlanFiled: true,
      }),
    ).toMatchObject({ available: true, lagDays: 60 });
    expect(creditProductAvailable('equipment_term', 'C')).toMatchObject({
      available: false,
      reason: 'RATING_TOO_LOW',
    });
    expect(creditProductAvailable('operating_line', 'C')).toMatchObject({
      available: true,
    });
    expect(
      creditProductAvailable('storage_facility', 'B', { newStorage: false }),
    ).toMatchObject({ available: false, reason: 'NEW_STORAGE_REQUIRED' });
    expect(creditProductAvailable('operating_line', 'D')).toMatchObject({
      available: false,
      reason: 'NO_NEW_CREDIT',
    });
  });

  test('published pricing, lags and the emergency micro-loan cap', () => {
    expect(creditRateSpreadPct('A')).toBe(2.5);
    expect(creditRateSpreadPct('C')).toBe(6.0);
    expect(creditRatePct('operating_line', 'A', 7.5)).toBeCloseTo(10.0, 6);
    expect(creditRatePct('operating_line', 'C', 7.5)).toBeCloseTo(13.5, 6);
    expect(creditProcessingLagDays('emergency_micro', 'C')).toBe(0);
    expect(creditProcessingLagDays('government_guaranteed', 'C')).toBe(21);

    expect(EMERGENCY_MICRO_LOAN_CAP_CENTS).toBe(500_000);
    expect(emergencyMicroLoanDrawCents(1_000_000)).toBe(500_000);
    expect(emergencyMicroLoanDrawCents(100_000)).toBe(100_000);
    expect(emergencyMicroLoanInterestCents(500_000, 1)).toBe(40_000);
  });

  test('rating derives from signals and moves with events', () => {
    expect(
      ratingFromSignals({
        debtToNav: 0.2,
        interestCoverageLast60d: 3,
        paymentHistory: 1,
        farmSizeAc: 500,
        landEquity: 0.6,
      }),
    ).toBe('A');
    expect(
      ratingFromSignals({
        debtToNav: 0.8,
        interestCoverageLast60d: 3,
        paymentHistory: 1,
        farmSizeAc: 500,
        landEquity: 0.6,
      }),
    ).toBe('C');
    expect(applyRatingEvent('C', 'defaulted_loan')).toBe('D');
    expect(applyRatingEvent('A', 'missed_lease_payment')).toBe('B');
    expect(applyRatingEvent('A', 'profitable_season')).toBe('A');
    expect(() => creditDecision('C', -1, 'operating_line')).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#non-crop insurance]]
describe('non-crop insurance', () => {
  test('an under-insured bin loses proportionally to the coinsurance shortfall', () => {
    // Replacement value 100,000; required cover 80% = 80,000; carried 40,000.
    expect(coinsurancePenaltyFactor(40_000, 100_000)).toBeCloseTo(0.5, 6);
    expect(coinsurancePayoutCents(10_000, 40_000, 80_000)).toBe(5_000);
    expect(deductiblePayoutCents(10_000, 1_000, 40_000, 80_000)).toBe(4_000);
    // Fully insured recovers in full.
    expect(coinsurancePenaltyFactor(80_000, 100_000)).toBeCloseTo(1, 6);
    expect(coinsurancePayoutCents(10_000, 80_000, 80_000)).toBe(10_000);
    expect(nonCropPremiumCents(100_000, 0.004)).toBe(400);
  });

  test('a lapsed policy pays nothing for events before re-enrolment', () => {
    expect(policyActive(100, 100)).toBe(true);
    expect(policyActive(100, 150)).toBe(false);
    expect(policyActive(100, 150, 140)).toBe(true);
    expect(policyActive(100, 130, 140)).toBe(false);

    const base = {
      noticeMet: true,
      carriedCents: 80_000,
      requiredCents: 80_000,
      deductibleCents: 1_000,
    };
    expect(claimPayoutCents(10_000, { ...base, policyActive: true })).toBe(
      9_000,
    );
    expect(claimPayoutCents(10_000, { ...base, policyActive: false })).toBe(0);
    expect(
      claimPayoutCents(10_000, {
        ...base,
        policyActive: true,
        noticeMet: false,
      }),
    ).toBe(0);
  });

  test('a second non-crop incident only recovers the remaining annual cap', () => {
    const base = {
      noticeMet: true,
      policyActive: true,
      carriedCents: 80_000,
      requiredCents: 80_000,
      deductibleCents: 0,
      sumInsuredCents: 80_000,
      annualCapCents: 50_000,
    };
    const first = claimPayoutCents(30_000, { ...base, annualPaidCents: 0 });
    expect(first).toBe(30_000);
    // The same policy's second contained incident can only recover the rest.
    expect(claimPayoutCents(30_000, { ...base, annualPaidCents: first })).toBe(
      20_000,
    );
    expect(claimPayoutCents(10_000, { ...base, annualPaidCents: 50_000 })).toBe(
      0,
    );
  });

  test('the sales-closing filing uses the RMA deadline, not an earlier day', () => {
    const requirement = COMPLIANCE_FILING_REQUIREMENTS.find(
      (candidate) => candidate.id === 'insurance_sales_closing',
    );
    expect(requirement?.dueDay).toBe(RMA_INSURANCE_DEADLINES.salesClosingDay);
    // The RMA sales-closing date is Jan-based and converts to a run day; the
    // filing deadline, enrollment cutoff and void check all read that value.
    const dueDay = RMA_INSURANCE_DEADLINES.salesClosingDay;
    expect(
      coverageVoidForFilings([`filed:insurance_sales_closing:${dueDay}`])
        .reasons,
    ).not.toContain('insurance_sales_closing');
    // Missing or late is still a void, and the reason is named.
    expect(coverageVoidForFilings([]).reasons).toContain(
      'insurance_sales_closing',
    );
    expect(
      coverageVoidForFilings([`filed:insurance_sales_closing:${dueDay + 1}`])
        .reasons,
    ).toContain('insurance_sales_closing');
  });

  test('the appeal window is anchored to the denial day', () => {
    const denied = {
      deniedCents: 10_000,
      denied: true,
      evidenceComplete: true,
    };
    // The loss-day basis closed the window before a day-365 denial existed.
    expect(
      insuranceAppealDecision({
        ...denied,
        lossDay: 300,
        denialDay: 365,
        appealDay: 366,
      }).reason,
    ).toBe('late');
    // The tool supplies the denial day as the window coordinate, so a
    // day-365 denial stays appealable for the published 60 days.
    const anchored = insuranceAppealDecision({
      ...denied,
      lossDay: 365,
      denialDay: 365,
      appealDay: 400,
    });
    expect(anchored.overturned).toBe(true);
    expect(anchored.deadlineDay).toBe(425);
    expect(anchored.denialDay).toBe(365);
    expect(
      insuranceAppealDecision({
        ...denied,
        lossDay: 365,
        denialDay: 365,
        appealDay: 426,
      }).reason,
    ).toBe('late');
  });

  test('a harvest record anchors the crop-loss notice day', () => {
    const state = buildStartingState(catalog);
    expect(recordedCropLossDay(state, 'corn', 0)).toBeUndefined();
    const withHarvest: typeof state = {
      ...state,
      harvestLog: [
        { cropId: 'corn', yearIndex: 0, day: 120, bushels: 10, acres: 5 },
        { cropId: 'corn', yearIndex: 0, day: 100, bushels: 8, acres: 5 },
        { cropId: 'soybean', yearIndex: 0, day: 90, bushels: 9, acres: 5 },
        { cropId: 'corn', yearIndex: 1, day: 60, bushels: 9, acres: 5 },
      ],
    };
    // Earliest matching crop-year record wins; other crops/years are ignored.
    expect(recordedCropLossDay(withHarvest, 'corn', 0)).toBe(100);
  });

  test('premium rises after a claim and the notice clock is enforced', () => {
    expect(renewalPremiumCents(1_000, 0)).toBe(1_000);
    expect(renewalPremiumCents(1_000, 1)).toBe(1_150);
    expect(renewalPremiumCents(1_000, 10)).toBe(1_600); // capped at +60%

    expect(claimNoticeMet(100, 101)).toBe(true);
    expect(claimNoticeMet(100, 130)).toBe(true);
    expect(claimNoticeMet(100, 131)).toBe(false);
    expect(() => claimNoticeMet(100, 99)).toThrow(RangeError);
  });

  test('underwriter inspection and unreported assets', () => {
    expect(underwriterInspection(0, false)).toEqual({
      premiumUpliftPct: 0,
      exclusions: [],
      renewalOffered: true,
    });
    const dirty = underwriterInspection(5_000, false);
    expect(dirty.premiumUpliftPct).toBeCloseTo(0.1, 6);
    expect(dirty.exclusions).toContain('NEGLIGENT_MAINTENANCE');
    const unrecorded = underwriterInspection(0, true);
    expect(unrecorded.premiumUpliftPct).toBeCloseTo(0.2, 6);
    expect(unrecorded.renewalOffered).toBe(false);

    expect(assetCovered(50, undefined, 100)).toBe(false);
    expect(assetCovered(50, 60, 100)).toBe(true);
    expect(assetCovered(50, 60, 55)).toBe(false);
    expect(() => assetCovered(60, 50, 100)).toThrow(RangeError);

    const status = nonCropPolicyStatus({
      sumInsuredCents: 40_000,
      replacementValueCents: 100_000,
      rate: 0.004,
      renewalDay: 100,
      currentDay: 150,
      claimCount: 1,
    });
    expect(status.active).toBe(false);
    expect(status.penaltyFactor).toBeCloseTo(0.5, 6);
    expect(status.premiumCents).toBe(184); // 160 base, +15% for one claim
  });
});

// @lat: [[unit-engine#Engine unit tests#specialty contracts and seed IP]]
describe('specialty contracts and seed IP', () => {
  test('a contaminated lot is downgraded and paid at the failed-lot price', () => {
    expect(contaminationDowngrade('grade_1', true)).toBe('grade_1_downgraded');
    expect(contaminationDowngrade('grade_1', false)).toBe('grade_1');
    expect(failedLotPriceCents(800)).toBe(760);
    expect(
      identityPreservedSettlementCents({
        quantityBu: 100,
        commodityPriceCentsPerBu: 800,
        ipPremiumCentsPerBu: 60,
        passedSpec: true,
      }),
    ).toBe(86_000);
    expect(
      identityPreservedSettlementCents({
        quantityBu: 100,
        commodityPriceCentsPerBu: 800,
        ipPremiumCentsPerBu: 60,
        passedSpec: false,
      }),
    ).toBe(76_000);
    expect(ipPremiumCents(100, 60)).toBe(6_000);
    expect(contractSettlementCents(10, 500, 100)).toBe(4_900);
  });

  test('saving patented trait seed triggers the audit fine and blocks planting', () => {
    const audit = stewardshipAudit(true);
    expect(audit.blocked).toBe(true);
    expect(audit.code).toBe('LICENSE_REQUIRED');
    expect(audit.fineCents).toBeGreaterThan(0);
    expect(plantingBlocked(true)).toBe(true);

    const clean = stewardshipAudit(false);
    expect(clean).toEqual({ blocked: false, fineCents: 0 });
    expect(plantingBlocked(false)).toBe(false);
  });

  test('isolation, cleanout, sampling, refuge and seed-order rules', () => {
    expect(cleanoutHoursRequired(4, 2)).toBe(10);
    expect(cleanoutComplete(9, 10)).toBe(false);
    expect(cleanoutComplete(10, 10)).toBe(true);

    expect(isolationDistanceMet(300, 300)).toBe(true);
    expect(isolationDistanceMet(200, 300)).toBe(false);

    expect(offTypeToleranceMet(0.019)).toBe(true);
    expect(offTypeToleranceMet(0.03)).toBe(false);

    expect(refugeComplianceMet(20, 100)).toBe(true);
    expect(refugeComplianceMet(19, 100)).toBe(false);

    expect(seedOrderCancellationFeeCents(1_000, false)).toBe(0);
    expect(seedOrderCancellationFeeCents(1_000, true)).toBe(100);

    expect(
      maltingBarleySettlementCents({
        quantity: 100,
        contractPriceCents: 700,
        feedPriceCents: 500,
        discountCents: 20,
        specsMet: true,
      }),
    ).toBe(70_000);
    expect(
      maltingBarleySettlementCents({
        quantity: 100,
        contractPriceCents: 700,
        feedPriceCents: 500,
        discountCents: 20,
        specsMet: false,
      }),
    ).toBe(48_000);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(EMERGENCY_MICRO_LOAN_CAP_CENTS).not.toBeAny();
expectTypeOf(applyRatingEvent).not.toBeAny();
expectTypeOf(assetCovered).not.toBeAny();
expectTypeOf(claimNoticeMet).not.toBeAny();
expectTypeOf(claimPayoutCents).not.toBeAny();
expectTypeOf(cleanoutComplete).not.toBeAny();
expectTypeOf(cleanoutHoursRequired).not.toBeAny();
expectTypeOf(coinsurancePayoutCents).not.toBeAny();
expectTypeOf(coinsurancePenaltyFactor).not.toBeAny();
expectTypeOf(contaminationDowngrade).not.toBeAny();
expectTypeOf(contractSettlementCents).not.toBeAny();
expectTypeOf(creditDecision).not.toBeAny();
expectTypeOf(creditProcessingLagDays).not.toBeAny();
expectTypeOf(creditProductAvailable).not.toBeAny();
expectTypeOf(creditRatePct).not.toBeAny();
expectTypeOf(creditRateSpreadPct).not.toBeAny();
expectTypeOf(deductiblePayoutCents).not.toBeAny();
expectTypeOf(emergencyMicroLoanDrawCents).not.toBeAny();
expectTypeOf(emergencyMicroLoanInterestCents).not.toBeAny();
expectTypeOf(failedLotPriceCents).not.toBeAny();
expectTypeOf(identityPreservedSettlementCents).not.toBeAny();
expectTypeOf(ipPremiumCents).not.toBeAny();
expectTypeOf(isolationDistanceMet).not.toBeAny();
expectTypeOf(maltingBarleySettlementCents).not.toBeAny();
expectTypeOf(nonCropPolicyStatus).not.toBeAny();
expectTypeOf(nonCropPremiumCents).not.toBeAny();
expectTypeOf(offTypeToleranceMet).not.toBeAny();
expectTypeOf(plantingBlocked).not.toBeAny();
expectTypeOf(policyActive).not.toBeAny();
expectTypeOf(ratingFromSignals).not.toBeAny();
expectTypeOf(refugeComplianceMet).not.toBeAny();
expectTypeOf(renewalPremiumCents).not.toBeAny();
expectTypeOf(requiresCommercialDenial).not.toBeAny();
expectTypeOf(requiresRatingB).not.toBeAny();
expectTypeOf(seedOrderCancellationFeeCents).not.toBeAny();
expectTypeOf(stewardshipAudit).not.toBeAny();
expectTypeOf(underwriterInspection).not.toBeAny();
