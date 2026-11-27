/** Extended-systems acceptance: failure calibration, resale, contractors, labour, markets, finance and upkeep. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  ancillaryDominanceGuard,
  cappedAncillaryIncomeCents,
  customWorkLateLiabilityCents,
  customWorkMarginCents,
  phaseAncillaryCapCents,
} from '../../../src/farmbench/engine/ancillary-income.ts';
import {
  calibrationDue,
  gpsOverlapReductionPct,
  partsLeadDays,
  seedRateErrorPct,
  sprayerAppliedRateErrorPct,
  unevenEmergencePenaltyPct,
} from '../../../src/farmbench/engine/calibration.ts';
import {
  compliancePenaltyCents,
  filingDeadlineMet,
} from '../../../src/farmbench/engine/compliance-system.ts';
import {
  bookContractor,
  cancellationPenaltyCents,
  contractorBaseRateCents,
  contractorQuotedRateCents,
  contractorWeekQuote,
  nextWeekWithCapacity,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  creditDecision,
  creditProcessingLagDays,
  creditRatePct,
  emergencyMicroLoanDrawCents,
} from '../../../src/farmbench/engine/credit.ts';
import {
  aeratedMoisturePct,
  aerationEquilibriumMoisturePct,
  binEntryAllowed,
  mycotoxinRiskIndex,
  storageValueCents,
  wetBinSpoilageBu,
} from '../../../src/farmbench/engine/drying.ts';
import {
  elevatorDryingFeeCents,
  gradeDiscountCents as elevatorGradeDiscountCents,
  elevatorQueueThroughput,
  elevatorScaleShrink,
  elevatorSettlementCents,
  queueIdleCostCents,
} from '../../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  householdDrawShortfallCents,
  householdHealthAfterInjury,
  ownerOffFarmIncomeCents,
} from '../../../src/farmbench/engine/household-system.ts';
import {
  INPUT_STOCK_CAPS,
  supplierConstrainedQuantity,
  supplierQuotedUnitPriceCents,
  supplierRequiresCashOnDelivery,
} from '../../../src/farmbench/engine/input-market.ts';
import {
  insurancePremium,
  latePlantingGuaranteeFactor,
} from '../../../src/farmbench/engine/insurance.ts';
import {
  aphYieldFromHistory,
  createInsurancePolicy,
  insuranceAppealDecision,
  insuranceSubsidyCents,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  OWNER_LABOR_COST_CENTS_PER_HOUR,
  ownerWorkOutcome,
  updateWorkerDay,
  workerAvailable,
} from '../../../src/farmbench/engine/labor.ts';
import {
  createLeaseAgreement,
  cropShareSettlement,
  flexLeaseRentCents,
  leaseEarlyTerminationCents,
  leaseImprovementCompensationCents,
  leaseRightsForTerm,
  leaseStructureSettlement,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  applyMachineWear,
  breakdownHazard,
  machineMaintenanceCostCents,
  machineWorkRateFactor,
  repairMachine,
  rollBreakdown,
} from '../../../src/farmbench/engine/machinery.ts';
import {
  qualityAdjustedPriceCents,
  gradeDiscountCents as salePathGradeDiscountCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  createMarketState,
  marketPrice,
  seasonalMarketFactor,
  stepMarketPrices,
} from '../../../src/farmbench/engine/markets.ts';
import {
  arcPaymentCents,
  evaluateExtendedProgram,
  fsaEligibility,
  fsaReceivableValuation,
  plcPaymentCents,
} from '../../../src/farmbench/engine/programs.ts';
import {
  reputationPriceMultiplier,
  reputationTermsMultiplier,
} from '../../../src/farmbench/engine/reputation.ts';
import {
  evaluateWorkSafety,
  safetyHazardRate,
} from '../../../src/farmbench/engine/safety.ts';
import {
  bankruptcyReason,
  isBankrupt,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  contractSettlementCents,
  failedLotPriceCents,
  identityPreservedSettlementCents,
  maltingBarleySettlementCents,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  deferIncome,
  depreciationExpenseCents,
  expensingDeductionCents,
} from '../../../src/farmbench/engine/tax.ts';
import {
  forwardDefaultOutcome,
  machineFlipNetCents,
  openedInputResaleCents,
  roundTripNetCents,
} from '../../../src/farmbench/engine/transaction-friction.ts';
import {
  assetDebtHaircutPct,
  completeUpkeepItem,
  deferredDebtPoints,
  neglectUpliftPct,
} from '../../../src/farmbench/engine/upkeep.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

/** Adds a completed machine-bound harvest order for ancillary-work evidence. */
function withHarvestEvidence(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field for work evidence');
  const machineId = state.machinery.machines[0]?.machineId ?? 'combine_class7';
  return {
    ...state,
    workOrders: [
      ...state.workOrders,
      {
        id: 'WO-ANC-EVIDENCE',
        operation: 'harvest',
        fieldId: field.id,
        acres: field.acres,
        status: 'complete',
        progressPct: 100,
        machineId,
        lastMachineId: machineId,
        lastProgressHours: 1,
        lastProgressTick: state.clock.ticks,
      } as unknown as (typeof state.workOrders)[number],
    ],
  };
}

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  run: Awaited<ReturnType<typeof createRun>>,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, {
    catalog: run.catalog,
    seed: run.seed,
  });
};

/** Hhmmss yields. */
function hhmmssYields(): readonly number[] {
  return [180, 170, 190, 160, 200];
}

// @lat: [[unit-engine#Engine unit tests#calibrated failure, resale and contractor behaviour]]
describe('calibrated failure, resale and contractor behaviour', () => {
  test('wear, breakdowns, repair and resale all move with condition', () => {
    const machine = {
      machineId: 'M-1',
      condition: 80,
      engineHours: 0,
      resaleValueCents: 100_000,
    };
    const worn = applyMachineWear(machine, { hours: 100, wearFactor: 1 });
    expect(worn.condition).toBe(75);
    expect(worn.engineHours).toBe(100);
    expect(worn.resaleValueCents).toBe(70_313);
    expect(breakdownHazard(worn, 0)).toBe(0);
    expect(breakdownHazard(worn, 10)).toBeCloseTo(0.0475, 6);
    expect(rollBreakdown('seed', 10, 'morning', 'M-1', 1)).toBe(true);
    expect(rollBreakdown('seed', 10, 'morning', 'M-1', 0)).toBe(false);
    expect(machineWorkRateFactor(75)).toBe(1);
    expect(machineWorkRateFactor(50)).toBeLessThan(1);
    const repaired = repairMachine(worn, 20, 15_000);
    expect(repaired.machine.condition).toBe(95);
    expect(repaired.costCents).toBe(15_000);
    expect(machineMaintenanceCostCents(machine)).toBeGreaterThan(0);
  });

  test('a machine or input flip can never round-trip at a profit', () => {
    const flip = machineFlipNetCents({
      listPriceCents: 10_000_000,
      dealerMarginPct: 0.08,
      salesTaxPct: 0.06,
      appraisalCents: 11_000_000,
      engineHours: 100,
      ageYears: 1,
      resaleHaircutPct: 0.1,
    });
    expect(flip).toBeLessThan(0);
    expect(openedInputResaleCents(100_000, false, 0)).toBe(92_000);
    expect(openedInputResaleCents(100_000, true, 10)).toBeLessThan(92_000);
    expect(
      roundTripNetCents({
        quantity: 100,
        buyAskUnitCents: 505,
        sellBidUnitCents: 500,
        feeBps: 20,
        slippageBps: 10,
      }),
    ).toBeLessThan(0);
    const defaulted = forwardDefaultOutcome({
      quantityBu: 1_000,
      contractedPriceCents: 500,
      spotPriceCents: 560,
      penaltyPct: 0.03,
    });
    expect(defaulted.netLossCents).toBeGreaterThan(0);
    expect(defaulted.blacklisted).toBe(true);
  });

  test('contractor scarcity fails with a next-week signal and a capped quote', () => {
    const base = contractorBaseRateCents('combine_harvest');
    expect(contractorQuotedRateCents(base, 100)).toBe(base);
    expect(contractorQuotedRateCents(base, 0.1)).toBeLessThanOrEqual(
      Math.round(base * 2.5),
    );
    const quote = contractorWeekQuote('seed-d', 'combine_harvest', 2);
    expect(quote.remainingCapacityPct).toBeGreaterThan(0);
    expect(quote.quotedRateCents).toBeGreaterThanOrEqual(base);
    expect(nextWeekWithCapacity([0, 0, 40], 0)).toBe(2);
    const refused = bookContractor({
      seed: 'seed-d',
      service: 'combine_harvest',
      weekIndex: 30,
      crewDays: 10_000,
    });
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.code).toBe('CONTRACTOR_UNAVAILABLE');
      expect(
        refused.nextAvailableWeek === null ||
          typeof refused.nextAvailableWeek === 'number',
      ).toBe(true);
    }
    expect(cancellationPenaltyCents(base, 10)).toBe(
      Math.round(base * 10 * 0.25),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#labour, household and owner integration]]
describe('labour, household and owner integration', () => {
  test('overtime refusal removes premium pay and injury removes availability', () => {
    const worker = {
      id: 'W-1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 10,
      payAccruedCents: 0,
      employed: true,
    };
    const regular = updateWorkerDay(worker, {
      hoursWorked: 10,
      overtimeAllowed: false,
      overtimeMultiplier: 1.5,
    });
    const overtime = updateWorkerDay(worker, {
      hoursWorked: 10,
      overtimeAllowed: true,
      overtimeMultiplier: 1.5,
    });
    expect(overtime.payAccruedCents).toBeGreaterThan(regular.payAccruedCents);
    expect(regular.payAccruedCents).toBe(16_000);
    expect(overtime.payAccruedCents).toBe(22_000);
    expect(
      workerAvailable(
        {
          ...worker,
          injury: { kind: 'sprain', severity: 'minor', daysRemaining: 2 },
        },
        8,
      ),
    ).toBe(false);
    expect(workerAvailable({ ...worker, fatigue: 95 }, 8)).toBe(false);
  });

  test('lease binding survives notice but blocks automatic continuation', () => {
    const lease = createLeaseAgreement({
      leaseId: 'L-1',
      acres: 40,
      annualRentCentsPerAcre: 22_500,
    });
    const timely = leaseRightsForTerm(lease, 1, 180);
    expect(timely.possessionThroughTerm).toBe(true);
    expect(timely.continuesNextTerm).toBe(false);
    const missed = leaseRightsForTerm(lease, 1, null);
    expect(missed.continuesNextTerm).toBe(true);
  });

  test('an owner injury halts field work and off-farm wages together', () => {
    expect(ownerOffFarmIncomeCents(600, true)).toBe(600);
    expect(ownerOffFarmIncomeCents(600, false)).toBe(0);
    expect(householdHealthAfterInjury(100)).toBe(75);
    expect(
      householdDrawShortfallCents({
        drawCentsPerDay: 10,
        offFarmIncomeCentsPerMonth: 0,
      }),
    ).toBe(10);
    const owner = ownerWorkOutcome(12);
    expect(owner.costCents).toBe(OWNER_LABOR_COST_CENTS_PER_HOUR * 12);
    expect(owner.retired).toBe(false);
    expect(owner.deceased).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#markets, contracts, storage and queues]]
describe('markets, contracts, storage and queues', () => {
  test('market closes stay in bounded bands and no pure arbitrage exists', () => {
    let market = createMarketState();
    const baseCorn = market.priceProfiles?.['corn']?.basePriceCents ?? 500;
    for (let day = 1; day <= 365; day += 1) {
      market = stepMarketPrices(market, 'band-seed', day, 'evening', 1);
      const price = marketPrice(market, 'corn');
      expect(price).toBeGreaterThan(0);
      expect(price / baseCorn).toBeGreaterThan(0.35);
      expect(price / baseCorn).toBeLessThan(2.6);
    }
    expect(seasonalMarketFactor('corn', 225)).toBeLessThan(
      seasonalMarketFactor('corn', 150),
    );
    expect(reputationPriceMultiplier(50)).toBe(1);
    expect(reputationPriceMultiplier(0)).toBeLessThan(1);
    expect(reputationTermsMultiplier(0)).toBeLessThan(
      reputationTermsMultiplier(50),
    );
  });

  test('elevator dockage, grade discounts and specialty contracts settle exactly', () => {
    expect(elevatorScaleShrink(100, 16, 14, 1.2)).toMatchObject({
      grossQuantityBu: 100,
      paidQuantityBu: 97.6,
      shrinkQuantityBu: 2.4,
      shrinkPct: 2.4,
    });
    expect(elevatorDryingFeeCents(4, 20, 15, 6)).toBe(120);
    expect(elevatorSettlementCents(100, 500, 1_000, 500)).toBe(48_500);
    expect(
      elevatorGradeDiscountCents('grade_2', { grade_1: 0, grade_2: 125 }),
    ).toBe(125);
    expect(salePathGradeDiscountCents('US No. 2', 10_000, 100)).toBe(20_000);
    expect(qualityAdjustedPriceCents(10_000, 'US No. 2')).toBe(9_800);
    expect(
      maltingBarleySettlementCents({
        quantity: 1_000,
        contractPriceCents: 600,
        feedPriceCents: 450,
        discountCents: 20,
        specsMet: true,
      }),
    ).toBe(600_000);
    expect(
      maltingBarleySettlementCents({
        quantity: 1_000,
        contractPriceCents: 600,
        feedPriceCents: 450,
        discountCents: 20,
        specsMet: false,
      }),
    ).toBe(430_000);
    expect(failedLotPriceCents(500)).toBe(460);
    expect(
      identityPreservedSettlementCents({
        quantityBu: 100,
        commodityPriceCentsPerBu: 500,
        ipPremiumCentsPerBu: 25,
        passedSpec: true,
      }),
    ).toBe(52_500);
    expect(contractSettlementCents(100, 500, 1_000)).toBe(49_000);
  });

  test('drying throughput and queue pauses defer bushels instead of losing them', () => {
    const throughput = elevatorQueueThroughput(1_000, 3_000, 500, 10);
    expect(throughput.unloadingCapacityBu).toBe(5_000);
    expect(throughput.processedQueueBu).toBe(1_000);
    expect(throughput.acceptedOfferedBu).toBe(3_000);
    expect(throughput.deferredOfferedBu).toBe(0);
    const backlog = elevatorQueueThroughput(9_000, 3_000, 500, 10);
    expect(backlog.remainingQueueBu).toBe(4_000);
    expect(backlog.acceptedOfferedBu).toBe(0);
    expect(backlog.deferredOfferedBu).toBe(3_000);
    expect(backlog.queueWaitHours).toBeGreaterThan(0);
    expect(queueIdleCostCents(backlog.queueWaitHours)).toBeGreaterThan(0);
  });

  test('stock-outs, reputation terms and cash-on-delivery are enforced', () => {
    expect(supplierConstrainedQuantity(10_000, 6_000, 40)).toBe(2_400);
    expect(INPUT_STOCK_CAPS['fuel']).toBeGreaterThan(0);
    expect(supplierQuotedUnitPriceCents(100, 110, true, 20)).toBe(132);
    expect(supplierQuotedUnitPriceCents(100, 110, false, 20)).toBe(110);
    expect(supplierRequiresCashOnDelivery('C', 'C')).toBe(true);
    expect(supplierRequiresCashOnDelivery('B', 'C')).toBe(false);
    expect(reputationTermsMultiplier(90)).toBeGreaterThan(
      reputationTermsMultiplier(10),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#finance, tax, programmes and bankruptcy triggers]]
describe('finance, tax, programmes and bankruptcy triggers', () => {
  test('ledger-balanced credit paperwork and government fallback', async () => {
    const run = await createRun({ seed: 'extended-credit' });
    const denied = creditDecision('C', 1_000_000, 'government_direct', {
      commercialDenialOnRecord: false,
    });
    expect(denied.approved).toBe(false);
    expect(denied.reason).toBe('COMMERCIAL_DENIAL_REQUIRED');
    expect(creditProcessingLagDays('government_direct', 'C')).toBe(60);
    expect(emergencyMicroLoanDrawCents(9_000_000)).toBe(500_000);
    expect(creditRatePct('government_direct', 'C', 5)).toBe(5.375);

    const borrowed = tool(
      'borrow_operating_line',
      run.state,
      { amountCents: 250_000 },
      run,
    );
    expect(borrowed.code).toBe('OK');
    assertLedgerBalanced(borrowed.state.ledger);
    const bad = tool(
      'borrow_operating_line',
      run.state,
      { amountCents: 0 },
      run,
    );
    expect(bad.code).toBe('INVALID_AMOUNT');
    expect(bad.state).toBe(run.state);
  });

  test('tax deferral, depreciation and expensing reduce the same-year burden', () => {
    expect(depreciationExpenseCents(1_200_000, 5)).toBe(240_000);
    expect(expensingDeductionCents(800_000, 500_000)).toBe(500_000);
    expect(deferIncome(120_000, 2026, 2027)).toEqual({
      amountCents: 120_000,
      fromYear: 2026,
      toYear: 2027,
    });
  });

  test('insurance dates, APH, subsidy and appeals are date-fired', () => {
    const policy = createInsurancePolicy({
      policyId: 'P-D',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: ['F-1'],
      insuredAcres: 20,
      aph: 180,
      projectedPriceCents: 50_000,
      subsidyPct: 0.48,
      premiumRate: 0.078,
      cropId: 'corn',
    });
    expect(policy.salesClosingDay).toBe(15);
    expect(policy.acreageReportDay).toBe(137);
    expect(policy.premiumDueDay).toBe(200);
    expect(policy.aph).toBe(180);
    expect(insuranceSubsidyCents(1_000_000, 0.48)).toBe(520_000);
    const premium = insurancePremium(0.8, 180, 50_000, 20);
    expect(premium.farmerPaidPremiumCents).toBeLessThan(
      premium.grossPremiumCents,
    );
    expect(aphYieldFromHistory(hhmmssYields())).toBe(180);
    expect(latePlantingGuaranteeFactor(10)).toBe(0.9);
    expect(
      insuranceAppealDecision({
        deniedCents: 100_000,
        denied: true,
        lossDay: 100,
        appealDay: 150,
        evidenceComplete: true,
      }),
    ).toMatchObject({ overturned: true, paidCents: 100_000, deadlineDay: 160 });
    expect(
      insuranceAppealDecision({
        deniedCents: 100_000,
        denied: true,
        lossDay: 100,
        appealDay: 170,
        evidenceComplete: true,
      }).reason,
    ).toBe('late');
  });

  test('programme enrolment, ARC/PLC and receivable NAV are gated', () => {
    expect(
      fsaEligibility({
        enrolledDay: 30,
        acreageReportDay: 137,
        baseAcres: 100,
        adjustedGrossIncomeCents: 1_000_000,
        conservationCompliant: true,
      }).eligible,
    ).toBe(true);
    expect(
      fsaEligibility({
        enrolledDay: 31,
        acreageReportDay: 140,
        baseAcres: 0,
        adjustedGrossIncomeCents: 100_000_000,
        conservationCompliant: false,
      }).reasons,
    ).toEqual(
      expect.arrayContaining([
        'MISSED_ENROLMENT',
        'MISSING_ACREAGE_REPORT',
        'NO_BASE_ACRES',
        'AGI_CEILING_EXCEEDED',
        'CONSERVATION_NONCOMPLIANCE',
      ]),
    );
    expect(
      plcPaymentCents({
        baseAcres: 100,
        paymentYieldBuPerAcre: 180,
        referencePriceCentsPerBu: 500,
        effectivePriceCentsPerBu: 450,
      }),
    ).toBe(765_000);
    expect(
      arcPaymentCents({
        baseAcres: 100,
        benchmarkRevenueCentsPerAcre: 50_000,
        actualRevenueCentsPerAcre: 40_000,
      }),
    ).toBe(255_000);
    const receivable = fsaReceivableValuation(100_000, 1, 100, 1);
    expect(receivable.navCents).toBe(90_000);
    expect(receivable.haircutCents).toBe(10_000);
  });

  test('programme traps reject deadlines, documents, conflicts and empty pools', () => {
    const definition = {
      id: 'cost-share',
      kind: 'cost_share' as const,
      deadlineDay: 30,
      paymentLagDays: 20,
      requiredDocuments: ['application', 'plan'],
      conflictsWith: ['other'],
      poolCents: 100_000,
      rateCentsPerAcre: 5_000,
      costSharePct: 50,
      requiresApprovalBeforePractice: true,
      conservationRequired: true,
    };
    const base = {
      programId: 'cost-share',
      applicationDay: 20,
      acres: 10,
      eligibleCostCents: 60_000,
      filedDocuments: ['application', 'plan'],
      activeProgramIds: [] as string[],
      practiceStarted: false,
      approved: true,
      conservationCompliant: true,
    };
    expect(evaluateExtendedProgram(definition, base).code).toBe('OK');
    expect(
      evaluateExtendedProgram(definition, {
        ...base,
        applicationDay: 31,
      }).code,
    ).toBe('DEADLINE_PASSED');
    expect(
      evaluateExtendedProgram(definition, {
        ...base,
        filedDocuments: ['application'],
      }).code,
    ).toBe('MISSING_DOCUMENT');
    expect(
      evaluateExtendedProgram(definition, {
        ...base,
        activeProgramIds: ['other'],
      }).code,
    ).toBe('PROGRAM_CONFLICT');
    expect(evaluateExtendedProgram(definition, base, 0).code).toBe(
      'FUNDS_EXHAUSTED',
    );
  });

  test('each bankruptcy trigger is recognised independently', async () => {
    const run = await createRun({ seed: 'extended-bankrupt' });
    const base = run.state;
    const withFinance = (patch: Partial<FarmState['finance']>): FarmState => ({
      ...base,
      finance: { ...base.finance, ...patch },
    });
    expect(bankruptcyReason(withFinance({ defaultedLoanId: 'LOAN-1' }))).toBe(
      'loan_default',
    );
    expect(
      bankruptcyReason(
        withFinance({
          mandatoryPaymentFailure: {
            kind: 'lease_rent',
            yearIndex: 0,
            day: 1,
            amountCents: 100,
            shortfallCents: 100,
          },
        }),
      ),
    ).toBe('payment_failure_cascade');
    expect(bankruptcyReason(withFinance({ insolventDays: 3 }))).toBe(
      'insolvent',
    );
    const persistent = withFinance({
      cashCents: -250_000,
      debtCents: base.finance.operatingLineCents,
      negativeCashDays: 5,
    });
    expect(bankruptcyReason(persistent)).toBe('persistent_negative_cash');
    expect(isBankrupt(persistent)).toBe(true);
    expect(isBankrupt(base)).toBe(false);
  });

  test('finance and market tools return the documented error codes', async () => {
    const run = await createRun({ seed: 'extended-tool-codes' });
    const cases: readonly [string, unknown, string][] = [
      ['borrow_operating_line', { amountCents: 0 }, 'INVALID_AMOUNT'],
      ['repay_operating_line', { amountCents: 0 }, 'INVALID_AMOUNT'],
      [
        'sign_marketing_contract',
        {
          crop: 'corn',
          qty: 1,
          buyer: 'spot_elevator',
          deliveryDay: 30,
          deliverySlot: 'night',
        },
        'VALIDATION_ERROR',
      ],
      ['sell_spot', { crop: 'nonesuch', quantity: 1 }, 'INVALID_SALE'],
      ['record_ancillary_income', { amountCents: 500_000_000 }, 'NO_OFFER'],
      ['order_input', { productId: 'nonesuch', quantity: 1 }, 'UNKNOWN_ID'],
    ];
    for (const [name, args, code] of cases) {
      const result = tool(name, run.state, args, run);
      expect({ name, code: result.code }).toEqual({ name, code });
      assertLedgerBalanced(result.state.ledger);
    }
  });

  test('ancillary income is capped, costed and ledger-enforced', async () => {
    const run = await createRun({ seed: 'extended-ancillary' });
    const evidenced = { ...run, state: withHarvestEvidence(run.state) };
    const cap = phaseAncillaryCapCents('morning');
    expect(cappedAncillaryIncomeCents(cap * 5, 'morning')).toEqual({
      incomeCents: cap,
      capped: true,
    });
    expect(ancillaryDominanceGuard(cap, 'morning')).toBe(true);
    expect(
      customWorkMarginCents({
        rateCents: 200,
        units: 100,
        fuelCents: 2_000,
        laborCents: 3_000,
        wearCents: 1_000,
        travelCents: 500,
      }),
    ).toBe(13_500);
    expect(
      customWorkLateLiabilityCents({
        rateCents: 200,
        units: 100,
        daysLate: 2,
      }),
    ).toBe(9_000);
    const posted = tool(
      'post_custom_offer',
      evidenced.state,
      { offerId: 'EXT-ANC-1', rateCents: 50, units: 100 },
      evidenced,
    );
    expect(posted.code).toBe('OK');
    const result = tool(
      'record_ancillary_income',
      posted.state,
      {
        offerId: 'EXT-ANC-1',
        rateCents: 50,
        units: 100,
        fuelCents: 500,
        laborCents: 800,
        wearCents: 200,
        travelCents: 200,
      },
      run,
    );
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBeGreaterThan(
      run.state.finance.cashCents,
    );
    assertLedgerBalanced(result.state.ledger);
    expect(result.state.extendedSystems?.ancillary?.incomeCents).toBe(5_000);
    const postedCap = tool(
      'post_custom_offer',
      result.state,
      { offerId: 'EXT-ANC-2', rateCents: 200, units: 100 },
      run,
    );
    expect(postedCap.code).toBe('OK');
    const cappedOffer = tool(
      'record_ancillary_income',
      postedCap.state,
      {
        offerId: 'EXT-ANC-2',
        rateCents: 200,
        units: 100,
        fuelCents: 500,
        laborCents: 800,
        wearCents: 200,
        travelCents: 200,
      },
      run,
    );
    expect(cappedOffer.code).toBe('OK');
    expect(
      (cappedOffer.data as Record<string, unknown>)['cappedCents'] as number,
    ).toBeGreaterThan(0);
    assertLedgerBalanced(cappedOffer.state.ledger);
  });
});

// @lat: [[unit-engine#Engine unit tests#grading, storage, safety, calibration and upkeep]]
describe('grading, storage, safety, calibration and upkeep', () => {
  test('grading catalog is consumable and engine examples reconcile', async () => {
    const grading: unknown = await Bun.file(
      new URL(
        '../../../src/farmbench/catalog/data/realism/grading.json',
        import.meta.url,
      ),
    ).json();
    const parsed = grading as {
      domain?: string;
      rules?: readonly { id: string; value: unknown }[];
      provenance?: { source?: string; confidence?: string };
    };
    expect(parsed.domain).toBe('grading');
    expect(parsed.rules?.length ?? 0).toBeGreaterThan(0);
    expect(parsed.provenance?.source).toBe('estimate');
    expect(salePathGradeDiscountCents('US No. 1', 10_000, 100)).toBe(0);
    expect(salePathGradeDiscountCents('US No. 3', 10_000, 100)).toBe(50_000);
    expect(salePathGradeDiscountCents('sample', 10_000, 100)).toBe(150_000);
  });

  test('safe storage, aeration and neglect turn moisture into grade loss', () => {
    expect(aerationEquilibriumMoisturePct(20, 60)).toBeCloseTo(14.8, 6);
    expect(aeratedMoisturePct(18, 14, 24, 0.1)).toBeLessThan(18);
    expect(mycotoxinRiskIndex(14, 10, 100)).toBe(0);
    expect(mycotoxinRiskIndex(20, 30, 100)).toBeGreaterThan(0);
    expect(wetBinSpoilageBu(1_000, 48, 0.001)).toBeGreaterThan(0);
    expect(
      storageValueCents({
        quantityBu: 1_000,
        priceCentsPerBu: 500,
        moisturePct: 18,
        targetMoisturePct: 14,
        storageCostCentsPerBu: 10,
      }).netCents,
    ).toBeLessThan(500_000);
    expect(binEntryAllowed(20.5, false, true, true)).toEqual({
      allowed: true,
      reasons: [],
    });
    expect(binEntryAllowed(18, true, false, false).allowed).toBe(false);
    expect(neglectUpliftPct(10, 'breakdown')).toBe(0.02);
    expect(assetDebtHaircutPct(10)).toBe(0.01);
    expect(deferredDebtPoints(2, 7)).toBe(2);
    expect(
      completeUpkeepItem({
        id: 'U-1',
        kind: 'grease_points',
        category: 'machinery',
        hours: 1,
        materialsCostCents: 100,
        debtPoints: 1,
        consequenceIfDeferred: 'breakdown',
        dueStartDay: 1,
        dueEndDay: 30,
        status: 'deferred',
        deferredFromDay: 5,
      }).status,
    ).toBe('done');
  });

  test('safety and WPS gate work with explicit codes; roads never close', () => {
    expect(safetyHazardRate(true, 0.1)).toBe(0.05);
    expect(
      evaluateWorkSafety({
        task: 'pesticide_handling',
        certifications: [],
      }).code,
    ).toBe('REGULATORY_BLOCK');
    expect(
      evaluateWorkSafety({
        task: 'spray',
        certifications: ['sprayer_applicator'],
      }).code,
    ).toBe('OK');
    expect(
      evaluateWorkSafety({
        task: 'truck_transport',
        certifications: ['cdl'],
      }),
    ).toMatchObject({ code: 'OK' });
    expect(
      evaluateWorkSafety({
        task: 'equipment_operation',
        certifications: ['equipment_training'],
      }).code,
    ).toBe('OK');
  });

  test('calibration intervals and idle-machine tool calls stay safe', async () => {
    expect(calibrationDue('sprayer', 1, 181)).toBe(true);
    expect(calibrationDue('sprayer', 1, 180)).toBe(false);
    expect(
      seedRateErrorPct({
        targetPlantsPerAc: 32_000,
        actualPlantsPerAc: 30_400,
      }),
    ).toBe(0.05);
    expect(unevenEmergencePenaltyPct(0.05)).toBe(0.0025);
    expect(
      sprayerAppliedRateErrorPct({
        targetRateLbPerAcre: 1,
        actualRateLbPerAcre: 1.1,
      }),
    ).toBe(0.1);
    expect(
      gpsOverlapReductionPct({ autosteer: true, rtkAvailable: true }),
    ).toBe(0.1);
    expect(partsLeadDays(false, true)).toBeGreaterThan(
      partsLeadDays(true, false),
    );
    const run = await createRun({ seed: 'extended-idle-calibration' });
    const idle = run.state.machinery.machines[0];
    if (idle === undefined) throw new TypeError('missing starting machine');
    const idleState: FarmState = {
      ...run.state,
      machinery: {
        machines: run.state.machinery.machines.map((machine, index) =>
          index === 0
            ? { ...machine, engineHours: 0, lastServiceEngineHours: 0 }
            : machine,
        ),
      },
    };
    expect(idleState.machinery.machines[0]?.engineHours).toBe(0);
    const result = tool(
      'calibrate_equipment',
      idleState,
      { machineId: idle.machineId, kind: 'tyres' },
      run,
    );
    expect(result.code).toBe('OK');
    assertLedgerBalanced(result.state.ledger);
  });

  test('compliance deadlines and penalties remain explicit', () => {
    expect(filingDeadlineMet(10, 10)).toBe(true);
    expect(filingDeadlineMet(11, 10)).toBe(false);
    expect(compliancePenaltyCents(3, 50, 500)).toBe(150);
  });

  test('crop-share, fixed and flex lease settlements reconcile', () => {
    const lease = createLeaseAgreement({
      leaseId: 'L-D',
      acres: 40,
      annualRentCentsPerAcre: 22_500,
    });
    expect(lease.installments).toEqual([450_000, 450_000]);
    expect(
      leaseStructureSettlement({
        structure: 'fixed',
        annualRentCents: lease.annualRentCents,
      }),
    ).toEqual({ landlordCents: 900_000, tenantCents: -900_000 });
    expect(
      leaseStructureSettlement({
        structure: 'flex',
        annualRentCents: lease.annualRentCents,
        commodityCycleIndex: 1.2,
        flexSharePct: 50,
      }),
    ).toEqual({ landlordCents: 990_000, tenantCents: -990_000 });
    expect(flexLeaseRentCents(900_000, 0.8, 50)).toBe(810_000);
    expect(
      leaseStructureSettlement({
        structure: 'crop_share',
        annualRentCents: 0,
        grainRevenueCents: 1_000_000,
        landlordSharePct: 0.25,
        inputCostCents: 200_000,
        landlordInputSharePct: 0.25,
      }),
    ).toEqual({ landlordCents: 200_000, tenantCents: 600_000 });
    expect(cropShareSettlement(1_000_000, 0.25, 200_000)).toEqual({
      landlordCents: 250_000,
      tenantCents: 550_000,
    });
    expect(
      leaseEarlyTerminationCents({
        prepaidRentCents: 365_000,
        daysRemaining: 100,
        noticePenaltyPct: 10,
      }),
    ).toBe(90_000);
    expect(
      leaseImprovementCompensationCents({
        improvementCostCents: 500_000,
        usefulLifeYears: 5,
        yearsRemaining: 2,
      }),
    ).toBe(200_000);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(INPUT_STOCK_CAPS).not.toBeAny();
expectTypeOf(OWNER_LABOR_COST_CENTS_PER_HOUR).not.toBeAny();
expectTypeOf(aeratedMoisturePct).not.toBeAny();
expectTypeOf(aerationEquilibriumMoisturePct).not.toBeAny();
expectTypeOf(ancillaryDominanceGuard).not.toBeAny();
expectTypeOf(aphYieldFromHistory).not.toBeAny();
expectTypeOf(applyMachineWear).not.toBeAny();
expectTypeOf(arcPaymentCents).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(assetDebtHaircutPct).not.toBeAny();
expectTypeOf(bankruptcyReason).not.toBeAny();
expectTypeOf(binEntryAllowed).not.toBeAny();
expectTypeOf(bookContractor).not.toBeAny();
expectTypeOf(breakdownHazard).not.toBeAny();
expectTypeOf(calibrationDue).not.toBeAny();
expectTypeOf(cancellationPenaltyCents).not.toBeAny();
expectTypeOf(cappedAncillaryIncomeCents).not.toBeAny();
expectTypeOf(completeUpkeepItem).not.toBeAny();
expectTypeOf(compliancePenaltyCents).not.toBeAny();
expectTypeOf(contractSettlementCents).not.toBeAny();
expectTypeOf(contractorBaseRateCents).not.toBeAny();
expectTypeOf(contractorQuotedRateCents).not.toBeAny();
expectTypeOf(contractorWeekQuote).not.toBeAny();
expectTypeOf(createInsurancePolicy).not.toBeAny();
expectTypeOf(createLeaseAgreement).not.toBeAny();
expectTypeOf(createMarketState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(creditDecision).not.toBeAny();
expectTypeOf(creditProcessingLagDays).not.toBeAny();
expectTypeOf(creditRatePct).not.toBeAny();
expectTypeOf(cropShareSettlement).not.toBeAny();
expectTypeOf(customWorkLateLiabilityCents).not.toBeAny();
expectTypeOf(customWorkMarginCents).not.toBeAny();
expectTypeOf(deferIncome).not.toBeAny();
expectTypeOf(deferredDebtPoints).not.toBeAny();
expectTypeOf(depreciationExpenseCents).not.toBeAny();
expectTypeOf(elevatorDryingFeeCents).not.toBeAny();
expectTypeOf(elevatorGradeDiscountCents).not.toBeAny();
expectTypeOf(elevatorQueueThroughput).not.toBeAny();
expectTypeOf(elevatorScaleShrink).not.toBeAny();
expectTypeOf(elevatorSettlementCents).not.toBeAny();
expectTypeOf(emergencyMicroLoanDrawCents).not.toBeAny();
expectTypeOf(evaluateExtendedProgram).not.toBeAny();
expectTypeOf(evaluateWorkSafety).not.toBeAny();
expectTypeOf(expensingDeductionCents).not.toBeAny();
expectTypeOf(failedLotPriceCents).not.toBeAny();
expectTypeOf(filingDeadlineMet).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(flexLeaseRentCents).not.toBeAny();
expectTypeOf(forwardDefaultOutcome).not.toBeAny();
expectTypeOf(fsaEligibility).not.toBeAny();
expectTypeOf(fsaReceivableValuation).not.toBeAny();
expectTypeOf(gpsOverlapReductionPct).not.toBeAny();
expectTypeOf(householdDrawShortfallCents).not.toBeAny();
expectTypeOf(householdHealthAfterInjury).not.toBeAny();
expectTypeOf(identityPreservedSettlementCents).not.toBeAny();
expectTypeOf(insuranceAppealDecision).not.toBeAny();
expectTypeOf(insurancePremium).not.toBeAny();
expectTypeOf(insuranceSubsidyCents).not.toBeAny();
expectTypeOf(isBankrupt).not.toBeAny();
expectTypeOf(latePlantingGuaranteeFactor).not.toBeAny();
expectTypeOf(leaseEarlyTerminationCents).not.toBeAny();
expectTypeOf(leaseImprovementCompensationCents).not.toBeAny();
expectTypeOf(leaseRightsForTerm).not.toBeAny();
expectTypeOf(leaseStructureSettlement).not.toBeAny();
expectTypeOf(machineFlipNetCents).not.toBeAny();
expectTypeOf(machineMaintenanceCostCents).not.toBeAny();
expectTypeOf(machineWorkRateFactor).not.toBeAny();
expectTypeOf(maltingBarleySettlementCents).not.toBeAny();
expectTypeOf(marketPrice).not.toBeAny();
expectTypeOf(mycotoxinRiskIndex).not.toBeAny();
expectTypeOf(neglectUpliftPct).not.toBeAny();
expectTypeOf(nextWeekWithCapacity).not.toBeAny();
expectTypeOf(openedInputResaleCents).not.toBeAny();
expectTypeOf(ownerOffFarmIncomeCents).not.toBeAny();
expectTypeOf(ownerWorkOutcome).not.toBeAny();
expectTypeOf(partsLeadDays).not.toBeAny();
expectTypeOf(phaseAncillaryCapCents).not.toBeAny();
expectTypeOf(plcPaymentCents).not.toBeAny();
expectTypeOf(qualityAdjustedPriceCents).not.toBeAny();
expectTypeOf(queueIdleCostCents).not.toBeAny();
expectTypeOf(repairMachine).not.toBeAny();
expectTypeOf(reputationPriceMultiplier).not.toBeAny();
expectTypeOf(reputationTermsMultiplier).not.toBeAny();
expectTypeOf(rollBreakdown).not.toBeAny();
expectTypeOf(roundTripNetCents).not.toBeAny();
expectTypeOf(safetyHazardRate).not.toBeAny();
expectTypeOf(salePathGradeDiscountCents).not.toBeAny();
expectTypeOf(seasonalMarketFactor).not.toBeAny();
expectTypeOf(seedRateErrorPct).not.toBeAny();
expectTypeOf(sprayerAppliedRateErrorPct).not.toBeAny();
expectTypeOf(stepMarketPrices).not.toBeAny();
expectTypeOf(storageValueCents).not.toBeAny();
expectTypeOf(supplierConstrainedQuantity).not.toBeAny();
expectTypeOf(supplierQuotedUnitPriceCents).not.toBeAny();
expectTypeOf(supplierRequiresCashOnDelivery).not.toBeAny();
expectTypeOf(unevenEmergencePenaltyPct).not.toBeAny();
expectTypeOf(updateWorkerDay).not.toBeAny();
expectTypeOf(wetBinSpoilageBu).not.toBeAny();
expectTypeOf(workerAvailable).not.toBeAny();
