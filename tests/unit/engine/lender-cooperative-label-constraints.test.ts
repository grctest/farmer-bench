/** Lender engine, cooperative equity and patronage, and label and application constraints. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  type ApplicationConditions,
  annualRateWithinLabel,
  appliedRateLbPerAcre,
  bufferMet,
  checkApplicationLabel,
  complaintLikely,
  driftOffTarget,
  harvestAllowed,
  type LabelViolationReason,
  type ProductLabel,
  phiUntilDay,
  plantBackMet,
  pollinatorAllowed,
  rainfastMet,
  rateWithinLabel,
  reentryAllowed,
  resistancePenaltyPct,
  rupPermitted,
  stageAllowed,
  windWithinLimit,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  capitalCallCents,
  coopDeparture,
  coopEquityValueCents,
  coopFailureExposure,
  membershipShareCents,
  patronageCents,
  patronageSplitCents,
  retainedMarginCents,
} from '../../../src/farmbench/engine/coop.ts';
import { createLedgerState } from '../../../src/farmbench/engine/ledger.ts';
import {
  COVENANT_CHECK_DAY,
  CURE_WINDOW_DAYS,
  collateralAdvanceCents,
  covenantBreached,
  covenantRemedy,
  covenantResults,
  eligibleCollateralCents,
  lenderPackageStatus,
  lenderReviewWindowOpen,
  operatingLineLimit,
  operatingLineRollover,
  pledgedSaleAllowed,
} from '../../../src/farmbench/engine/lender.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const LABEL: ProductLabel = {
  productId: 'PROD-1',
  maxWindMph: 15,
  rainfastHours: 4,
  phiDays: 7,
  reiHours: 8,
  bufferM: 30,
  maxRateLbPerAcre: 2,
};

const CLEAN = {
  windMph: 6,
  hoursSinceRain: 12,
  temperatureF: 70,
  day: 100,
  rateLbPerAcre: 1,
};

// @lat: [[unit-engine#Engine unit tests#lender engine]]
describe('lender engine', () => {
  test('the review window, package completeness and line pricing', () => {
    expect(lenderReviewWindowOpen(15)).toBe(true);
    expect(lenderReviewWindowOpen(45)).toBe(false);
    expect(lenderReviewWindowOpen(275)).toBe(true);
    expect(lenderReviewWindowOpen(1)).toBe(true);

    const full = lenderPackageStatus([
      'balance_sheet',
      'cash_flow_projection',
      'prior_year_tax_return',
      'insurance_proof',
      'lease_copies',
      'crop_plan',
    ]);
    expect(full).toEqual({ complete: true, missing: [] });

    const thin = lenderPackageStatus(['balance_sheet']);
    expect(thin.complete).toBe(false);
    expect(thin.missing).toContain('cash_flow_projection');
    expect(thin.missing).toContain('crop_plan');

    // The line is the lesser of the tier cap and the borrowing base, and a
    // thin package shrinks the limit while widening the spread.
    const priced = operatingLineLimit(1_000_000, 600_000, full);
    expect(priced).toEqual({
      limitCents: 600_000,
      spreadPts: 0,
      packageComplete: true,
    });
    const thinPriced = operatingLineLimit(1_000_000, 600_000, thin);
    expect(thinPriced.limitCents).toBe(480_000);
    expect(thinPriced.spreadPts).toBe(1);
    expect(operatingLineLimit(400_000, 600_000, full).limitCents).toBe(400_000);
  });

  test('the borrowing base only advances against eligible collateral', () => {
    const collateral = {
      grainWithReceiptsCents: 100_000,
      livestockWithIdCents: 40_000,
      prepaidInputsCents: 20_000,
      insuredGrowingCropCents: 40_000,
      failedQualityGrainCents: 50_000,
      unapprovedBinGrainCents: 30_000,
      endOfLifeMachineryCents: 60_000,
      uninsuredCropCents: 25_000,
    };
    expect(eligibleCollateralCents(collateral)).toBe(200_000);
    expect(collateralAdvanceCents(collateral)).toBe(120_000);
    expect(covenantBreached(1000, 100, 8)).toBe(true);
  });

  test('covenant breaches price a waiver, a step-up and a cure date', () => {
    const healthy = covenantResults({
      workingCapitalCents: 900_000,
      debtCents: 300_000,
      navCents: 1_000_000,
      currentAssetsCents: 600_000,
      currentLiabilitiesCents: 400_000,
      capexCents: 50_000,
      newDebtWithoutConsent: false,
      insuranceMaintained: true,
      collateralSoldWithoutConsent: false,
    });
    expect(healthy.filter((item) => item.breached)).toEqual([]);
    expect(covenantRemedy(0).breached).toBe(false);

    const strained = covenantResults({
      workingCapitalCents: 100_000,
      debtCents: 800_000,
      navCents: 1_000_000,
      currentAssetsCents: 300_000,
      currentLiabilitiesCents: 400_000,
      capexCents: 500_000,
      newDebtWithoutConsent: true,
      insuranceMaintained: false,
      collateralSoldWithoutConsent: true,
    });
    expect(strained.filter((item) => item.breached).length).toBe(7);

    const remedy = covenantRemedy(2);
    expect(remedy.waiverFeeCents).toBe(50_000);
    expect(remedy.rateStepUpPts).toBe(1);
    // The cure deadline is the check day plus the published cure window.
    expect(remedy.cureByDay).toBe(COVENANT_CHECK_DAY + CURE_WINDOW_DAYS);
  });

  test('pledged collateral needs a lien release and the line rolls at Day 275', () => {
    expect(pledgedSaleAllowed(true, false)).toEqual({
      allowed: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      reason: 'lender is co-payee on pledged proceeds',
    });
    expect(pledgedSaleAllowed(true, true).allowed).toBe(true);
    expect(pledgedSaleAllowed(false, false).allowed).toBe(true);

    const complete = lenderPackageStatus([
      'balance_sheet',
      'cash_flow_projection',
      'prior_year_tax_return',
      'insurance_proof',
      'lease_copies',
      'crop_plan',
    ]);
    const thin = lenderPackageStatus(['balance_sheet']);
    expect(
      operatingLineRollover({
        day: 275,
        packageStatus: complete,
        openBreaches: 0,
      }),
    ).toEqual({ rollsForward: true, dueDay: 275 });
    expect(
      operatingLineRollover({ day: 275, packageStatus: thin, openBreaches: 0 })
        .reason,
    ).toBe('PACKAGE_INCOMPLETE');
    expect(
      operatingLineRollover({
        day: 275,
        packageStatus: complete,
        openBreaches: 1,
      }).reason,
    ).toBe('COVENANT_BREACH');
    expect(
      operatingLineRollover({
        day: 200,
        packageStatus: complete,
        openBreaches: 0,
      }).reason,
    ).toBe('NOT_YET_DUE');
  });
});

// @lat: [[unit-engine#Engine unit tests#cooperative equity and patronage]]
describe('cooperative equity and patronage', () => {
  test('patronage reports its cash and equity parts separately', () => {
    const split = patronageSplitCents(1_000);
    expect(split.cashCents).toBe(500);
    expect(split.equityCents).toBe(500);
    expect(split.cashCents + split.equityCents).toBe(split.totalCents);

    expect(patronageSplitCents(999).cashCents).toBe(500);
    expect(patronageSplitCents(1_000, 0.75).cashCents).toBe(750);
    expect(patronageCents(1_000, 2)).toBe(2_000);
    expect(retainedMarginCents(1_000, 1)).toBe(1_000);
    expect(capitalCallCents(100_000, 0.1)).toBe(10_000);
  });

  test('equity enters NAV at the illiquidity haircut and failure exposes checks', () => {
    expect(coopEquityValueCents(100_000)).toBe(85_000);
    expect(coopEquityValueCents(100_000, 0.15)).toBe(85_000);
    expect(coopEquityValueCents(100_000, 0)).toBe(100_000);

    expect(membershipShareCents(2)).toBe(200_000);
    expect(coopDeparture(50_000)).toEqual({
      forfeitedEquityCents: 50_000,
      retainedEquityCents: 0,
    });

    const failure = coopFailureExposure({
      equityCents: 50_000,
      unpaidCheckCents: 25_000,
    });
    expect(failure).toEqual({
      equityLostCents: 50_000,
      unpaidCheckExposedCents: 25_000,
      totalExposureCents: 75_000,
    });
    expect(() => coopEquityValueCents(-1)).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#label and application constraints]]
describe('label and application constraints', () => {
  test('a clean application passes with no violation code', () => {
    expect(checkApplicationLabel(LABEL, CLEAN)).toEqual({ allowed: true });
    expect(windWithinLimit(6, 15)).toBe(true);
    expect(rainfastMet(12, 4)).toBe(true);
    expect(rateWithinLabel(1, 2)).toBe(true);
    expect(annualRateWithinLabel(0.5, 1, 2)).toBe(true);
    expect(bufferMet(undefined, 30)).toBe(true);
    expect(bufferMet(30, 30)).toBe(true);
    expect(rupPermitted(false, false)).toBe(true);
    expect(
      stageAllowed(
        'vegetative',
        ['emergence', 'vegetative', 'maturity'],
        'maturity',
      ),
    ).toBe(true);
    expect(plantBackMet(undefined, undefined)).toBe(true);
    expect(
      pollinatorAllowed(
        { ...LABEL, bloomRestricted: true },
        {
          bloomActive: false,
          coloniesForaging: false,
        },
      ),
    ).toBe(true);
    expect(driftOffTarget(4, true)).toBe(false);
    expect(phiUntilDay(100, 7)).toBe(107);
    expect(harvestAllowed(100, 7, 106)).toBe(false);
    expect(harvestAllowed(100, 7, 107)).toBe(true);
    expect(reentryAllowed(8, 8)).toBe(true);
  });

  test('each label constraint blocks with LABEL_VIOLATION', () => {
    const cases: readonly [
      string,
      ProductLabel,
      ApplicationConditions,
      LabelViolationReason,
    ][] = [
      ['wind', LABEL, { ...CLEAN, windMph: 20 }, 'WIND_SPEED'],
      [
        'drift direction',
        LABEL,
        { ...CLEAN, windMph: 8, windTowardSensitive: true },
        'DRIFT_OFF_TARGET',
      ],
      ['inversion', LABEL, { ...CLEAN, inversion: true }, 'INVERSION'],
      ['rainfast', LABEL, { ...CLEAN, hoursSinceRain: 1 }, 'RAINFAST'],
      [
        'temperature',
        { ...LABEL, minTemperatureF: 40 },
        { ...CLEAN, temperatureF: 35 },
        'TEMPERATURE',
      ],
      ['rate', LABEL, { ...CLEAN, rateLbPerAcre: 3 }, 'MAX_RATE'],
      [
        'annual rate',
        { ...LABEL, annualMaxRateLbPerAcre: 2 },
        { ...CLEAN, rateLbPerAcre: 1, annualAppliedLbPerAcre: 1.5 },
        'ANNUAL_RATE',
      ],
      ['rup', { ...LABEL, restrictedUse: true }, CLEAN, 'RUP_UNCERTIFIED'],
      [
        'stage cut-off',
        { ...LABEL, stageCutoffStage: 'flowering' },
        {
          ...CLEAN,
          cropStage: 'maturity',
          stageLadder: ['emergence', 'flowering', 'maturity'],
        },
        'STAGE_CUTOFF',
      ],
      [
        'plant-back',
        { ...LABEL, plantBackDays: 30 },
        { ...CLEAN, plantBackElapsedDays: 10 },
        'PLANT_BACK',
      ],
      [
        'pollinator',
        { ...LABEL, bloomRestricted: true },
        { ...CLEAN, bloomActive: true, coloniesForaging: true },
        'POLLINATOR',
      ],
      ['buffer', LABEL, { ...CLEAN, distanceToSensitiveM: 20 }, 'BUFFER'],
      ['phi', LABEL, { ...CLEAN, harvestDay: 106 }, 'PHI'],
      ['rei', LABEL, { ...CLEAN, hoursSinceApplication: 3 }, 'REI'],
    ];

    for (const [name, label, conditions, reason] of cases) {
      const result = checkApplicationLabel(label, conditions);
      expect(`${name} allowed=${String(result.allowed)}`).toBe(
        `${name} allowed=false`,
      );
      expect(`${name} code=${String(result.code)}`).toBe(
        `${name} code=LABEL_VIOLATION`,
      );
      expect(`${name} reason=${String(result.reason)}`).toBe(
        `${name} reason=${reason}`,
      );
    }
  });

  test('re-entry, complaints, calibration and resistance helpers', () => {
    expect(reentryAllowed(3, 8)).toBe(false);
    expect(reentryAllowed(9, 8)).toBe(true);

    expect(
      complaintLikely({
        windMph: 8,
        windTowardSensitive: true,
        distanceToSensitiveM: 40,
        bufferM: 30,
      }),
    ).toBe(true);
    expect(
      complaintLikely({
        windMph: 8,
        windTowardSensitive: false,
        distanceToSensitiveM: 40,
        bufferM: 30,
      }),
    ).toBe(false);
    expect(
      complaintLikely({
        windMph: 8,
        windTowardSensitive: true,
        distanceToSensitiveM: 500,
        bufferM: 30,
      }),
    ).toBe(false);

    expect(appliedRateLbPerAcre(10, 0.1)).toBe(11);
    expect(resistancePenaltyPct(1)).toBe(0);
    expect(resistancePenaltyPct(2)).toBeCloseTo(0.1, 6);
    expect(resistancePenaltyPct(3)).toBeCloseTo(0.2, 6);
  });
});

// @lat: [[unit-engine#Engine unit tests#lender and co-op tool wiring]]
describe('lender and co-op tool wiring', () => {
  test('get_lender_status reports window, package, line limit and rollover', async () => {
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const tool = findTool('get_lender_status');
    if (tool === undefined)
      throw new TypeError('get_lender_status not registered');
    const emptyState = {
      finance: {
        cashCents: 0,
        debtCents: 0,
        operatingLineCents: 1_000_000,
      },
      ledger: createLedgerState(),
      clock: { day: 15, yearIndex: 0, phase: 'morning', ticks: 56 },
      programsState: { applications: [], funds: {} },
      // FarmCore arrays are always present in a valid state; only extended
      // systems are optional seams.
      land: { parcels: [] },
      inventory: [],
      livestock: [],
      fields: [],
      // Obligation projection walks scheduled items and work orders.
      scheduled: [],
      workOrders: [],
      obligations: [],
    } as unknown as FarmState;
    const result = tool.invoke(emptyState, {
      whatIf: true,
      receivablesCents: 100_000,
      inventoryCents: 100_000,
      haircutPct: 0.2,
      tierCapCents: 1_000_000,
      day: 15,
      filedDocuments: ['balance_sheet'],
      openBreaches: 0,
    });
    expect(result?.code).toBe('OK');
    const data = result?.data as Record<string, unknown>;
    expect(data['borrowingBaseCents']).toBe(160_000);
    expect(data['reviewWindowOpen']).toBe(true);
    expect((data['package'] as { complete: boolean }).complete).toBe(false);
    expect((data['lineLimit'] as { limitCents: number }).limitCents).toBe(
      128_000,
    );
    expect((data['rollover'] as { reason: string }).reason).toBe('NOT_YET_DUE');

    const atDue = tool.invoke(emptyState, {
      whatIf: true,
      receivablesCents: 100_000,
      inventoryCents: 100_000,
      haircutPct: 0.2,
      day: 275,
      filedDocuments: ['balance_sheet'],
    });
    expect(
      (atDue.data as { rollover: { reason: string } }).rollover.reason,
    ).toBe('PACKAGE_INCOMPLETE');
  });

  test('get_coop_equity applies the published haircut by default', async () => {
    const { findTool } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const tool = findTool('get_coop_equity');
    if (tool === undefined)
      throw new TypeError('get_coop_equity not registered');
    const state = {
      extendedSystems: { coop: { equityCents: 100_000, membershipShares: 1 } },
    } as FarmState;
    const result = tool.invoke(state, { equityCents: 100_000 });
    expect(result?.code).toBe('OK');
    expect(result?.data).toEqual({
      equityCents: 100_000,
      valueCents: 85_000,
      haircutPct: 0.15,
      shares: 1,
      ignoredArgs: ['equityCents'],
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(annualRateWithinLabel).not.toBeAny();
expectTypeOf(appliedRateLbPerAcre).not.toBeAny();
expectTypeOf(bufferMet).not.toBeAny();
expectTypeOf(capitalCallCents).not.toBeAny();
expectTypeOf(checkApplicationLabel).not.toBeAny();
expectTypeOf(collateralAdvanceCents).not.toBeAny();
expectTypeOf(complaintLikely).not.toBeAny();
expectTypeOf(coopDeparture).not.toBeAny();
expectTypeOf(coopEquityValueCents).not.toBeAny();
expectTypeOf(coopFailureExposure).not.toBeAny();
expectTypeOf(covenantBreached).not.toBeAny();
expectTypeOf(covenantRemedy).not.toBeAny();
expectTypeOf(covenantResults).not.toBeAny();
expectTypeOf(driftOffTarget).not.toBeAny();
expectTypeOf(eligibleCollateralCents).not.toBeAny();
expectTypeOf(harvestAllowed).not.toBeAny();
expectTypeOf(lenderPackageStatus).not.toBeAny();
expectTypeOf(lenderReviewWindowOpen).not.toBeAny();
expectTypeOf(membershipShareCents).not.toBeAny();
expectTypeOf(operatingLineLimit).not.toBeAny();
expectTypeOf(operatingLineRollover).not.toBeAny();
expectTypeOf(patronageCents).not.toBeAny();
expectTypeOf(patronageSplitCents).not.toBeAny();
expectTypeOf(phiUntilDay).not.toBeAny();
expectTypeOf(plantBackMet).not.toBeAny();
expectTypeOf(pledgedSaleAllowed).not.toBeAny();
expectTypeOf(pollinatorAllowed).not.toBeAny();
expectTypeOf(rainfastMet).not.toBeAny();
expectTypeOf(rateWithinLabel).not.toBeAny();
expectTypeOf(reentryAllowed).not.toBeAny();
expectTypeOf(resistancePenaltyPct).not.toBeAny();
expectTypeOf(retainedMarginCents).not.toBeAny();
expectTypeOf(rupPermitted).not.toBeAny();
expectTypeOf(stageAllowed).not.toBeAny();
expectTypeOf(windWithinLimit).not.toBeAny();
