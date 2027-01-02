/** Chunk-24 Night wiring: product ledgers, standing, MMP/tax depth, pledges, ARC, audits. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  auditComplianceFilings,
  CONSTRUCTION_REVIEW_PENALTY_CENTS,
  complianceAuditedKey,
  complianceMissingKey,
  recordConstructionReview,
  sweepMmpDeadlines,
} from '../../../src/farmbench/engine/compliance.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  compliancePenaltyCents,
} from '../../../src/farmbench/engine/compliance-system.ts';
import {
  commercialDenialOnRecord,
  creditRateBps,
  supplierHoldOnRecord,
} from '../../../src/farmbench/engine/credit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { fileLabourFiling } from '../../../src/farmbench/engine/labour-compliance.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  guaranteePricingCents,
  INCOMPLETE_PACKAGE_LIMIT_PCT,
  isCollateralPledged,
  lenderLineLimitFundKey,
  lenderStandingBand,
  lienSaleGuard,
  RETURNED_PAYMENT_FEE_CENTS,
} from '../../../src/farmbench/engine/lender.ts';
import {
  arcBenchmarkFundKey,
  arcPaymentCents,
  olympicAverageYield,
  recordArcBenchmark,
} from '../../../src/farmbench/engine/programs.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  depreciationScheduleCents,
  TAX_EXTENSION_PREFIX,
  taxFormReadout,
} from '../../../src/farmbench/engine/tax.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';

/** Runs one finance Night against a crafted clock. */
function nightTick(state: FarmState, day: number, yearIndex = 0): FarmState {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    yearIndex,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return createFinanceSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: 'chunk24-harness' },
  );
}

/** Invokes a finance tool by name. */
function invokeFinance(state: FarmState, name: string, args: unknown) {
  const entry = financeToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing finance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

function firstMachineId(state: FarmState): string {
  const machineId = state.machinery?.machines?.[0]?.machineId;
  if (machineId === undefined) throw new Error('state has no machine');
  return machineId;
}

// @lat: [[unit-engine#Engine unit tests#government product ledgers]]
describe('government product ledgers', () => {
  test('equipment_term approves, schedules, and disburses at the per-product rate', async () => {
    const run = await createRun({ seed: 'credit-equipment' });
    const requested = invokeFinance(run.state, 'request_credit', {
      product: 'equipment_term',
      amountCents: 200_000,
      rating: 'B',
      primePct: 8,
      collateralId: firstMachineId(run.state),
    });
    expect(requested.code).toBe('OK');
    const data = requested.data as Record<string, unknown>;
    expect(data['lagDays']).toBe(7);
    expect(data['rateBps']).toBe(creditRateBps('equipment_term', 'B', 8));
    expect(data['disbursementDay']).toBe(run.state.clock.day + 7);
    const scheduledId = data['scheduledId'] as string;
    // Nothing posts before the lag elapses.
    const before = nightTick(
      requested.state,
      (data['disbursementDay'] as number) - 1,
    );
    expect(
      (before.finance.termLoans ?? []).some((loan) =>
        loan.id.includes(scheduledId),
      ),
    ).toBe(false);
    const settled = nightTick(
      requested.state,
      data['disbursementDay'] as number,
    );
    const loan = (settled.finance.termLoans ?? []).find((candidate) =>
      candidate.id.includes(scheduledId),
    );
    // LEND-14: after the first request has disbursed, a second request for the
    // same product in the same year is refused; a different year is allowed.
    const replay = invokeFinance(settled, 'request_credit', {
      product: 'equipment_term',
      amountCents: 200_000,
    });
    expect(replay.code).toBe('DUPLICATE_CREDIT_REQUEST');
    const nextYear = {
      ...settled,
      clock: clockAtTick(settled.clock.ticks + 365 * 4),
    };
    expect(
      invokeFinance(nextYear, 'request_credit', {
        product: 'equipment_term',
        amountCents: 200_000,
        collateralId: firstMachineId(nextYear),
      }).code,
    ).toBe('OK');
    // Equipment financing takes the published 20% down payment, so the loan
    // principal is the requested amount net of equity.
    expect(data['requiredDownPaymentCents']).toBe(40_000);
    expect(data['financedPrincipalCents']).toBe(160_000);
    expect(loan?.balanceCents).toBe(160_000);
    expect(loan?.annualInterestBps).toBe(data['rateBps'] as number);
    expect(
      settled.notices.some((notice) => notice.code === 'CREDIT_DISBURSED'),
    ).toBe(true);
    // Per-product Night accrual prices the loan the following Night.
    const interestBefore = accountBalanceCents(settled.ledger, 'interest');
    const accrued = nightTick(settled, (data['disbursementDay'] as number) + 1);
    expect(accountBalanceCents(accrued.ledger, 'interest')).toBeGreaterThan(
      interestBefore,
    );
  });

  test('government_direct is denied without a denial on record, then unlocks', async () => {
    const run = await createRun({ seed: 'credit-direct-denied' });
    const denied = invokeFinance(run.state, 'request_credit', {
      product: 'government_direct',
      amountCents: 100_000,
      rating: 'C',
    });
    expect(denied.code).toBe('CREDIT_DENIED');
    expect((denied.data as Record<string, unknown>)['reason']).toBe(
      'COMMERCIAL_DENIAL_REQUIRED',
    );
    // A government-program refusal is not itself a commercial denial.
    expect(
      commercialDenialOnRecord(denied.state.programsState?.applications ?? []),
    ).toBe(false);
    const lowRated: FarmState = {
      ...denied.state,
      programsState: {
        applications: [
          ...(denied.state.programsState?.applications ?? []),
          'credit_rating:D',
        ],
        funds: denied.state.programsState?.funds ?? {},
      },
    };
    const recorded = invokeFinance(lowRated, 'request_credit', {
      product: 'equipment_term',
      amountCents: 50_000,
    });
    expect(recorded.code).toBe('CREDIT_DENIED');
    expect(
      commercialDenialOnRecord(
        recorded.state.programsState?.applications ?? [],
      ),
    ).toBe(true);
    const rated: FarmState = {
      ...recorded.state,
      programsState: {
        applications: [
          ...(recorded.state.programsState?.applications ?? []),
          'credit_rating:C',
          'filed:cash_flow_projection:0',
        ],
        funds: recorded.state.programsState?.funds ?? {},
      },
    };
    const packaged = invokeFinance(rated, 'file_lender_package', {
      documents: [
        'balance_sheet',
        'prior_year_tax_return',
        'insurance_proof',
        'lease_copies',
        'crop_plan',
      ],
    });
    expect(packaged.code).toBe('OK');
    // Caller labels alone no longer complete the package: seed the persisted
    // evidence markers the filing would record when the records exist.
    const evidenced: FarmState = {
      ...packaged.state,
      // A leveraged farm fails the commercial screen, which is the prerequisite
      // for the FSA direct fallback.
      finance: { ...packaged.state.finance, debtCents: 10_000_000 },
      programsState: {
        applications: [
          ...(packaged.state.programsState?.applications ?? []),
          'lender_doc:0:insurance_proof',
          'lender_doc:0:lease_copies',
          'lender_doc:0:crop_plan',
          'lender_doc:0:prior_year_tax_return',
        ],
        funds: packaged.state.programsState?.funds ?? {},
      },
    };
    const approved = invokeFinance(evidenced, 'request_credit', {
      product: 'government_direct',
      amountCents: 100_000,
      rating: 'C',
      cashFlowProjectionFiled: true,
      farmPlanFiled: true,
    });
    expect(approved.code).toBe('OK');
    expect((approved.data as Record<string, unknown>)['lagDays']).toBe(60);
  });

  test('a review-window filing keeps a usable line limit', async () => {
    const run = await createRun({ seed: 'lender-review-limit' });
    const reviewed: FarmState = {
      ...run.state,
      clock: clockAtTick((10 - 1) * 4),
      programsState: {
        applications: [
          ...(run.state.programsState?.applications ?? []),
          `lender_doc:${run.state.clock.yearIndex}:cash_flow_projection:PROJ-TEST`,
        ],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const filed = invokeFinance(reviewed, 'file_lender_package', {
      documents: [
        'balance_sheet',
        'prior_year_tax_return',
        'insurance_proof',
        'lease_copies',
        'crop_plan',
      ],
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as {
      inReviewWindow: boolean;
      packageComplete: boolean;
      missingEvidence: { document: string; enablingTool: string }[];
      lineLimit: { limitCents: number };
    };
    expect(data.inReviewWindow).toBe(true);
    // The opening farm holds no insurance policy, lease copies or crop plan,
    // so caller labels alone cannot complete the package. LCF-01: a year-zero
    // run accepts the opening-year no-prior-return rule instead of demanding a
    // tax return that cannot exist.
    expect(data.packageComplete).toBe(false);
    expect(data.missingEvidence.map((entry) => entry.document).sort()).toEqual([
      'crop_plan',
      'insurance_proof',
    ]);
    expect(
      data.missingEvidence.some(
        (entry) => entry.document === 'prior_year_tax_return',
      ),
    ).toBe(false);
    // The empty opening borrowing base is floored at the tier cap, so a
    // review-window filing cannot persist a zero ceiling.
    expect(data.lineLimit.limitCents).toBeGreaterThanOrEqual(100_000);
    expect(
      filed.state.programsState?.funds[
        lenderLineLimitFundKey(reviewed.clock.yearIndex)
      ],
    ).toBe(data.lineLimit.limitCents);
    const drawn = invokeFinance(filed.state, 'borrow_operating_line', {
      amountCents: 100_000,
    });
    expect(drawn.code).toBe('OK');
  });

  test('an incomplete package records the published haircut, not a zero limit', async () => {
    const run = await createRun({ seed: 'lender-review-haircut' });
    const reviewed: FarmState = {
      ...run.state,
      clock: clockAtTick((10 - 1) * 4),
    };
    const filed = invokeFinance(reviewed, 'file_lender_package', {
      documents: ['balance_sheet'],
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as { lineLimit: { limitCents: number } };
    expect(data.lineLimit.limitCents).toBeGreaterThan(0);
    expect(data.lineLimit.limitCents).toBeLessThanOrEqual(
      Math.round(
        reviewed.finance.operatingLineCents * INCOMPLETE_PACKAGE_LIMIT_PCT,
      ),
    );
  });

  test('a fully evidenced package reports complete', async () => {
    const run = await createRun({ seed: 'lender-complete' });
    const yearIndex = run.state.clock.yearIndex;
    const state: FarmState = {
      ...run.state,
      programsState: {
        applications: [
          ...(run.state.programsState?.applications ?? []),
          `lender_doc:${yearIndex}:balance_sheet`,
          `lender_doc:${yearIndex}:cash_flow_projection:PROJ`,
          `lender_doc:${yearIndex}:prior_year_tax_return`,
          `lender_doc:${yearIndex}:insurance_proof`,
          `lender_doc:${yearIndex}:lease_copies`,
          `lender_doc:${yearIndex}:crop_plan`,
        ],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const filed = invokeFinance(state, 'file_lender_package', {
      documents: ['balance_sheet'],
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as {
      packageComplete: boolean;
      missingEvidence: readonly unknown[];
    };
    expect(data.packageComplete).toBe(true);
    expect(data.missingEvidence).toEqual([]);
  });

  test('a storage request without the down-payment cash is refused', async () => {
    const run = await createRun({ seed: 'lender-down-payment' });
    const poor: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 1_000 },
    };
    const refused = invokeFinance(poor, 'request_credit', {
      product: 'storage_facility',
      amountCents: 1_000_000,
    });
    expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect((refused.data as { requiredCents: number }).requiredCents).toBe(
      150_000,
    );
    expect(
      refused.state.scheduled.some(
        (item) => item.kind === 'credit_disbursement',
      ),
    ).toBe(false);
  });

  test('a funded request finances the amount net of the down payment', async () => {
    const run = await createRun({ seed: 'lender-down-payment-funded' });
    const cashBefore = run.state.finance.cashCents;
    const approved = invokeFinance(run.state, 'request_credit', {
      product: 'storage_facility',
      amountCents: 1_000_000,
    });
    expect(approved.code).toBe('OK');
    const data = approved.data as {
      amountCents: number;
      requiredDownPaymentCents: number;
      downPaymentPostedCents: number;
      financedPrincipalCents: number;
    };
    expect(data.requiredDownPaymentCents).toBe(150_000);
    expect(data.downPaymentPostedCents).toBe(150_000);
    expect(data.financedPrincipalCents).toBe(850_000);
    expect(data.amountCents).toBe(850_000);
    expect(approved.state.finance.cashCents).toBe(cashBefore - 150_000);
    expect(
      approved.state.scheduled.find(
        (item) => item.kind === 'credit_disbursement',
      )?.amountCents,
    ).toBe(850_000);
    expect(
      approved.state.ledger.postings.some((posting) =>
        posting.onceKey?.startsWith('credit_down_payment:'),
      ),
    ).toBe(true);
  });

  test('equipment financing takes its published 20% down payment', async () => {
    const run = await createRun({ seed: 'lender-equipment-down' });
    const rated: FarmState = {
      ...run.state,
      programsState: {
        applications: [
          ...(run.state.programsState?.applications ?? []),
          'credit_rating:B',
        ],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const approved = invokeFinance(rated, 'request_credit', {
      product: 'equipment_term',
      amountCents: 500_000,
      collateralId: firstMachineId(rated),
    });
    expect(approved.code).toBe('OK');
    expect(
      (approved.data as { requiredDownPaymentCents: number })
        .requiredDownPaymentCents,
    ).toBe(100_000);
  });

  test('denied commercial requests go on record as the unlock denial', async () => {
    const run = await createRun({ seed: 'credit-denial-record' });
    const rated: FarmState = {
      ...run.state,
      programsState: {
        applications: [
          ...(run.state.programsState?.applications ?? []),
          'credit_rating:C',
        ],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const denied = invokeFinance(rated, 'request_credit', {
      product: 'equipment_term',
      amountCents: 50_000,
      rating: 'C',
    });
    expect(denied.code).toBe('CREDIT_DENIED');
    expect(
      commercialDenialOnRecord(denied.state.programsState?.applications ?? []),
    ).toBe(true);
  });

  test('D rating is a hard decline everywhere', async () => {
    const run = await createRun({ seed: 'credit-rating-d' });
    const rated: FarmState = {
      ...run.state,
      programsState: {
        applications: [
          ...(run.state.programsState?.applications ?? []),
          'credit_rating:D',
        ],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const denied = invokeFinance(rated, 'request_credit', {
      product: 'supplier_credit',
      amountCents: 10_000,
      rating: 'A',
    });
    expect(denied.code).toBe('CREDIT_DENIED');
    expect((denied.data as Record<string, unknown>)['reason']).toBe(
      'NO_NEW_CREDIT',
    );
  });

  test('rejects line and micro products with a pointer to their own tools', async () => {
    const run = await createRun({ seed: 'credit-wrong-tool' });
    expect(
      invokeFinance(run.state, 'request_credit', {
        product: 'operating_line',
        amountCents: 10_000,
      }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      invokeFinance(run.state, 'request_credit', {
        product: 'hologram_loan',
        amountCents: 10_000,
      }).code,
    ).toBe('VALIDATION_ERROR');
  });
});

// @lat: [[unit-engine#Engine unit tests#pledge writer and lien guard]]
describe('pledge writer and lien guard', () => {
  test('pledge blocks the guard until a lien release', async () => {
    const run = await createRun({ seed: 'pledge-guard' });
    const grainLot = {
      id: 'L-GUARD-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 46_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    const state: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, grainLot],
    };
    const collateralId = grainLot.id;
    expect(lienSaleGuard([], collateralId).allowed).toBe(true);
    // Stored grain is pledgeable only with a live warehouse receipt.
    const receipt = invokeFinance(state, 'record_warehouse_receipt', {
      lotId: collateralId,
    });
    expect(receipt.code).toBe('OK');
    const pledged = invokeFinance(receipt.state, 'pledge_collateral', {
      collateralId,
      loanId: 'LOAN-1',
    });
    expect(pledged.code).toBe('OK');
    expect(
      isCollateralPledged(
        pledged.state.programsState?.applications ?? [],
        collateralId,
      ),
    ).toBe(true);
    expect(
      lienSaleGuard(
        pledged.state.programsState?.applications ?? [],
        collateralId,
      ),
    ).toMatchObject({
      allowed: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
    });
    const paidOff = invokeFinance(pledged.state, 'pay_off_lien', {
      collateralId,
    });
    expect(paidOff.code).toBe('OK');
    const released = invokeFinance(paidOff.state, 'release_lien', {
      collateralId,
    });
    expect(released.code).toBe('OK');
    expect(
      lienSaleGuard(
        released.state.programsState?.applications ?? [],
        collateralId,
      ).allowed,
    ).toBe(true);
  });

  test('release without a pledge is refused', async () => {
    const run = await createRun({ seed: 'release-no-pledge' });
    expect(
      invokeFinance(run.state, 'release_lien', { collateralId: 'LOT-9' }).code,
    ).toBe('NOT_PLEDGED');
  });

  test('a payoff releases only the collateral bound to its loan', async () => {
    const run = await createRun({ seed: 'pledge-loan-binding' });
    const boundLot = {
      id: 'L-BOUND-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 46_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    const otherLot = {
      id: 'L-OTHER-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 46_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    const loanId = 'credit-secured-test-loan';
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Secured test loan',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 10_000 },
        { accountId: 'term_loan', direction: 'credit', amountCents: 10_000 },
      ],
    );
    const base: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, boundLot, otherLot],
      ledger,
      finance: {
        ...run.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
        termLoans: [
          ...(run.state.finance.termLoans ?? []),
          {
            id: loanId,
            balanceCents: 10_000,
            annualInterestBps: 800,
            dueYearIndex: 1,
            dueDay: 100,
            principalCents: 10_000,
          },
        ],
      },
    };
    const receipted = [boundLot, otherLot].reduce(
      (state, lot) =>
        invokeFinance(state, 'record_warehouse_receipt', { lotId: lot.id })
          .state,
      base,
    );
    const bound = invokeFinance(receipted, 'pledge_collateral', {
      collateralId: boundLot.id,
      loanId,
    });
    expect(bound.code).toBe('OK');
    const other = invokeFinance(bound.state, 'pledge_collateral', {
      collateralId: otherLot.id,
    });
    expect(other.code).toBe('OK');
    // Paying the (empty) operating line stamps only the unbound pledge.
    const otherPaid = invokeFinance(other.state, 'pay_off_lien', {
      collateralId: otherLot.id,
    });
    expect(otherPaid.code).toBe('OK');
    // The bound pledge still refuses release until its own loan is paid.
    expect(
      invokeFinance(otherPaid.state, 'release_lien', {
        collateralId: boundLot.id,
      }).code,
    ).toBe('PAYOFF_REQUIRED');
    const boundPaid = invokeFinance(otherPaid.state, 'pay_off_lien', {
      collateralId: boundLot.id,
    });
    expect(boundPaid.code).toBe('OK');
    expect(
      (boundPaid.state.finance.termLoans ?? []).some(
        (loan) => loan.id === loanId,
      ),
    ).toBe(false);
    expect(
      invokeFinance(boundPaid.state, 'release_lien', {
        collateralId: boundLot.id,
      }).code,
    ).toBe('OK');
  });

  test('a disbursement with collateralId pledges the borrowing base', async () => {
    const run = await createRun({ seed: 'credit-pledge' });
    const machineId = firstMachineId(run.state);
    const requested = invokeFinance(run.state, 'request_credit', {
      product: 'dealer_financing',
      amountCents: 80_000,
      rating: 'B',
      collateralId: machineId,
    });
    expect(requested.code).toBe('OK');
    const data = requested.data as Record<string, unknown>;
    const settled = nightTick(
      requested.state,
      data['disbursementDay'] as number,
    );
    const apps = settled.programsState?.applications ?? [];
    expect(isCollateralPledged(apps, machineId)).toBe(true);
    expect(
      apps.some((entry) => entry.startsWith('collateral_pledge_pending:')),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#standing band, guarantees, returned payments and holds]]
describe('standing band, guarantees, returned payments and holds', () => {
  test('lenderStandingBand derives the counterparty band', () => {
    expect(
      lenderStandingBand({
        openBreaches: 0,
        packageComplete: true,
        rating: 'A',
      }),
    ).toBe('STRONG');
    expect(
      lenderStandingBand({
        openBreaches: 0,
        packageComplete: true,
        rating: 'C',
      }),
    ).toBe('STABLE');
    expect(
      lenderStandingBand({
        openBreaches: 0,
        packageComplete: false,
        rating: 'A',
      }),
    ).toBe('WATCH');
    expect(
      lenderStandingBand({
        openBreaches: 2,
        packageComplete: true,
        rating: 'A',
      }),
    ).toBe('RESTRICTED');
    expect(
      lenderStandingBand({
        openBreaches: 0,
        packageComplete: true,
        rating: 'D',
      }),
    ).toBe('RESTRICTED');
  });

  test('guaranteePricingCents prices the covered share', () => {
    const pricing = guaranteePricingCents({
      amountCents: 1_000_000,
      guaranteePct: 0.9,
      baseRateBps: 800,
    });
    expect(pricing.guaranteedCents).toBe(900_000);
    expect(pricing.feeCents).toBe(Math.round(900_000 * 0.015));
    expect(pricing.effectiveRateBps).toBe(800 - Math.round(200 * 0.9));
  });

  test('get_lender_status reports the band and optional guarantee', async () => {
    const run = await createRun({ seed: 'lender-status-band' });
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_lender_status',
    );
    if (entry === undefined) throw new Error('missing get_lender_status');
    const result = entry.tool.invoke(run.state, {
      whatIf: true,
      receivablesCents: 100_000,
      inventoryCents: 100_000,
      haircutPct: 0.2,
      day: 15,
      filedDocuments: ['balance_sheet'],
      openBreaches: 0,
      rating: 'B',
      guaranteePct: 0.9,
      guaranteedAmountCents: 1_000_000,
      baseRateBps: 800,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['standingBand']).toBe('WATCH');
    expect(data['rating']).toBe('B');
    expect(
      (data['guarantee'] as { guaranteedCents: number }).guaranteedCents,
    ).toBe(900_000);
  });

  test('returned payment posts the fee, downgrades, holds and blocks supplier credit', async () => {
    const run = await createRun({ seed: 'returned-payment' });
    const finesBefore = accountBalanceCents(run.state.ledger, 'fines');
    // LCF-05: a returned payment now requires a state-backed failed payment.
    const failedPayment: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        mandatoryPaymentFailure: {
          kind: 'lease_rent',
          yearIndex: run.state.clock.yearIndex,
          day: run.state.clock.day,
          amountCents: 100_000,
          shortfallCents: 100_000,
        },
      },
    };
    const recorded = invokeFinance(failedPayment, 'record_returned_payment', {
      supplierId: 'SUP-1',
    });
    expect(recorded.code).toBe('OK');
    expect(accountBalanceCents(recorded.state.ledger, 'fines')).toBe(
      finesBefore + RETURNED_PAYMENT_FEE_CENTS,
    );
    const data = recorded.data as Record<string, unknown>;
    expect(data).toMatchObject({
      priorRating: 'B',
      rating: 'C',
      supplierHold: 'supplier_hold:SUP-1',
    });
    expect(
      recorded.state.notices.some(
        (notice) => notice.code === 'RETURNED_PAYMENT',
      ),
    ).toBe(true);
    const blocked = invokeFinance(recorded.state, 'request_credit', {
      product: 'supplier_credit',
      amountCents: 5_000,
      rating: 'C',
      supplierId: 'SUP-1',
    });
    expect(blocked.code).toBe('CREDIT_DENIED');
    expect((blocked.data as Record<string, unknown>)['reason']).toBe(
      'SUPPLIER_HOLD',
    );
    expect(
      supplierHoldOnRecord(
        blocked.state.programsState?.applications ?? [],
        'SUP-1',
      ),
    ).toBe(true);
    const replay = invokeFinance(recorded.state, 'record_returned_payment', {
      supplierId: 'SUP-1',
    });
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(accountBalanceCents(replay.state.ledger, 'fines')).toBe(
      finesBefore + RETURNED_PAYMENT_FEE_CENTS,
    );
    const nextYear = {
      ...recorded.state,
      clock: { ...recorded.state.clock, yearIndex: 1 },
    };
    expect(
      invokeFinance(nextYear, 'record_returned_payment', {
        supplierId: 'SUP-1',
      }).code,
    ).toBe('OK');
    const cleared = invokeFinance(blocked.state, 'clear_supplier_hold', {
      supplierId: 'SUP-1',
      reinstate: true,
    });
    expect(cleared.code).toBe('OK');
    const reopened = invokeFinance(cleared.state, 'request_credit', {
      product: 'supplier_credit',
      amountCents: 5_000,
      rating: 'C',
      supplierId: 'SUP-1',
    });
    expect(reopened.code).toBe('OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#tax depth]]
describe('tax depth', () => {
  test('depreciation schedule sums to cost with the remainder last', () => {
    const schedule = depreciationScheduleCents(100_000, 3);
    expect(schedule).toHaveLength(3);
    expect(schedule.reduce((total, value) => total + value, 0)).toBe(100_000);
    expect(schedule[2]).toBe(100_000 - 33_333 * 2);
  });

  test('taxFormReadout nets prepayments into a balance or refund', () => {
    const balanced = taxFormReadout({
      incomeCents: 1_000_000,
      deductionsCents: 100_000,
      depreciationCents: 12_000,
      expensingCents: 30_000,
      prepaidCents: 50_000,
    });
    expect(balanced.taxableIncomeCents).toBe(858_000);
    expect(balanced.taxDueCents).toBe(171_600);
    expect(balanced.balanceDueCents).toBe(121_600);
    expect(balanced.refundCents).toBe(0);
    const refund = taxFormReadout({
      incomeCents: 100_000,
      deductionsCents: 0,
      prepaidCents: 50_000,
    });
    expect(refund.balanceDueCents).toBe(0);
    expect(refund.refundCents).toBe(30_000);
  });

  test('get_tax_forms derives the form from state and reports ignored caller figures', async () => {
    const run = await createRun({ seed: 'tax-forms' });
    const result = invokeFinance(run.state, 'get_tax_forms', {
      incomeCents: 1_000_000,
      deductionsCents: 100_000,
      assetCostCents: 120_000,
      usefulLifeYears: 10,
      expensingEligibleCents: 50_000,
      expensingLimitCents: 30_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    const form = data['form'] as Record<string, number>;
    expect(form['incomeCents']).toBe(0);
    expect(form['taxableIncomeCents']).toBe(0);
    const validation = data['validation'] as {
      ok: boolean;
      violations: readonly string[];
      ignoredArgs: readonly string[];
    };
    expect(validation.ok).toBe(false);
    expect(validation.violations).toContain('BASIS_NOT_RECORDED');
    expect(validation.ignoredArgs).toContain('assetCostCents');
    // A valid expensing limit within the Section 179 cap is honoured.
    expect(validation.ignoredArgs).not.toContain('expensingLimitCents');
    expect(
      (data['depreciationSchedule'] as number[]).reduce((a, b) => a + b, 0),
    ).toBe(0);
    expect(data['prepaidCents']).toBe(0);
    expect(data['yearEndComplete']).toBe(false);
  });

  test('day-365 posts an extension memo only with unfiled ledger income', async () => {
    const run = await createRun({ seed: 'tax-extension' });
    const quiet = nightTick(run.state, 365);
    expect(
      (quiet.programsState?.applications ?? []).some((entry) =>
        entry.startsWith(TAX_EXTENSION_PREFIX),
      ),
    ).toBe(false);
    const ledger = postLedgerEntry(run.state.ledger, run.state.clock, 'Sales', [
      { accountId: 'crop_sales', direction: 'credit', amountCents: 600_000 },
      { accountId: 'cash', direction: 'debit', amountCents: 600_000 },
    ]);
    const earning: FarmState = {
      ...run.state,
      ledger,
      finance: { ...run.state.finance, cashCents: 600_000 },
    };
    const extended = nightTick(earning, 365);
    expect(
      (extended.programsState?.applications ?? []).includes(
        `${TAX_EXTENSION_PREFIX}0`,
      ),
    ).toBe(true);
    expect(
      extended.notices.some((notice) => notice.code === 'TAX_EXTENSION_FILED'),
    ).toBe(true);
    // Exactly once.
    const again = nightTick(extended, 365);
    expect(
      (again.programsState?.applications ?? []).filter((entry) =>
        entry.startsWith(TAX_EXTENSION_PREFIX),
      ),
    ).toHaveLength(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#MMP enforcement]]
describe('MMP enforcement', () => {
  /** Files both labour records on time so the Night only prices MMP duties. */
  function withLabourFilings(
    state: FarmState,
    yearIndex = state.clock.yearIndex,
  ): FarmState {
    const clock = { ...state.clock, yearIndex, day: 1 };
    let filed = state;
    for (const filingId of [
      'minimum_wage_report',
      'guest_worker_plan',
      'pesticide_applicator_filing',
    ] as const) {
      const result = fileLabourFiling(filed, filingId, clock);
      if (!result.ok) throw new TypeError(result.code);
      filed = result.state;
    }
    return filed;
  }

  /** State with a recorded initial MMP filing at 1200 AU, anniversary day 100. */
  function withMmpPlan(state: FarmState): FarmState {
    const filedAt = {
      yearIndex: 0,
      day: 100,
      phase: 'morning' as const,
      ticks: 99 * 4,
    };
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: 1,
          ...(state.extendedSystems?.compliance ?? {}),
          manureManagementPlan: {
            initialFiledAt: { ...filedAt },
            initialFeePaid: true,
            anniversaryMonth: 6,
            anniversaryDayOfCropYear: 100,
            filings: [
              {
                id: 'MMP-INITIAL-0-1',
                kind: 'initial' as const,
                filedAt: { ...filedAt },
                coveredCropYearIndices: [0],
                animalUnitCapacity: 1200,
                facilityInstanceIds: ['MF-1'],
                manureApplicationRecordIds: [],
                feeCents: 25_000,
                recordsRetainedThroughYearIndex: 5,
                submissionStatus: 'simulation_recorded_unverified' as const,
              },
            ],
          },
        },
      },
    };
  }

  test('unpaid annual update past the grace posts a late penalty once', async () => {
    const run = await createRun({ seed: 'mmp-late' });
    const seeded = withMmpPlan(run.state);
    const finesBefore = accountBalanceCents(seeded.ledger, 'fines');
    const late = nightTick(seeded, 200, 1);
    expect(
      late.notices.some((notice) => notice.code === 'MMP_ANNUAL_UPDATE_LATE'),
    ).toBe(true);
    expect(accountBalanceCents(late.ledger, 'fines')).toBeGreaterThan(
      finesBefore,
    );
    expect(
      (late.programsState?.applications ?? []).includes('mmp_penalized:1'),
    ).toBe(true);
    const again = nightTick(late, 201, 1);
    expect(accountBalanceCents(again.ledger, 'fines')).toBe(
      accountBalanceCents(late.ledger, 'fines'),
    );
  });

  test('within the anniversary grace the update stays quiet', async () => {
    const run = await createRun({ seed: 'mmp-grace' });
    const seeded = withLabourFilings(withMmpPlan(run.state), 1);
    const reviewed = invokeFinance(seeded, 'record_construction_review', {
      yearIndex: 0,
    });
    expect(reviewed.code).toBe('OK');
    const finesBefore = accountBalanceCents(reviewed.state.ledger, 'fines');
    const next = nightTick(reviewed.state, 110, 1);
    expect(
      next.notices.some((notice) => notice.code === 'MMP_ANNUAL_UPDATE_LATE'),
    ).toBe(false);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(finesBefore);
  });

  test('large confinements without a review are penalized once, then pass', async () => {
    const run = await createRun({ seed: 'mmp-construction' });
    const seeded = withLabourFilings(withMmpPlan(run.state));
    const finesBefore = accountBalanceCents(seeded.ledger, 'fines');
    const acreage = COMPLIANCE_FILING_REQUIREMENTS.find(
      (candidate) => candidate.id === 'acreage_report',
    );
    if (acreage?.dueDay === undefined) {
      throw new Error('missing acreage report schedule');
    }
    const missingPenaltyCents = compliancePenaltyCents(
      200 - acreage.dueDay,
      acreage.dailyPenaltyCents,
      acreage.penaltyCapCents,
    );
    const flagged = nightTick(seeded, 200, 0);
    expect(
      flagged.notices.some(
        (notice) => notice.code === 'CONSTRUCTION_REVIEW_OVERDUE',
      ),
    ).toBe(true);
    expect(accountBalanceCents(flagged.ledger, 'fines')).toBe(
      finesBefore + CONSTRUCTION_REVIEW_PENALTY_CENTS + missingPenaltyCents,
    );
    expect(
      flagged.notices.some(
        (notice) =>
          notice.code === 'COMPLIANCE_PENALTY' &&
          notice.message.includes('not filed'),
      ),
    ).toBe(true);
    expect(flagged.programsState?.applications).toContain(
      `${complianceMissingKey('acreage_report', 0)}:${missingPenaltyCents}`,
    );
    const recorded = invokeFinance(flagged, 'record_construction_review', {
      yearIndex: 1,
    });
    expect(recorded.code).toBe('OK');
    const finesAfter = accountBalanceCents(recorded.state.ledger, 'fines');
    const next = nightTick(withLabourFilings(recorded.state, 1), 200, 1);
    // No repeat construction penalty; the annual-update penalty (10% of
    // the 18_000c provisional fee) and the year-1 unfiled acreage-report
    // penalty post for the now-due year.
    expect(
      next.notices.some(
        (notice) => notice.id === 'NOTICE-CONSTRUCTION-REVIEW-1',
      ),
    ).toBe(false);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(
      finesAfter + missingPenaltyCents + 1_800,
    );
    // Direct helper stays a strict no-op without a recorded plan.
    expect(sweepMmpDeadlines(run.state, run.state.clock)).toBe(run.state);
    expect(recordConstructionReview([], 2)).toEqual([
      'construction_review:2:passed',
    ]);
  });
});

// @lat: [[unit-engine#Engine unit tests#ARC benchmark writer]]
describe('ARC benchmark writer', () => {
  test('olympic average drops the high and low with 3+ years', () => {
    expect(olympicAverageYield([150, 170, 190])).toBe(170);
    expect(olympicAverageYield([150, 170])).toBe(160);
  });

  test('recordArcBenchmark prices history times the Lane-A price', () => {
    const record = recordArcBenchmark({
      crop: 'corn',
      yieldsBuPerAcre: [150, 170, 190],
      priceCentsPerBu: 500,
      latestYearIndex: 2,
    });
    expect(record.averageYieldBuPerAcre).toBe(170);
    expect(record.benchmarkCentsPerAcre).toBe(85_000);
    expect(record.historyYears).toBe(3);
    expect(record.applicationKeys).toHaveLength(3);
    expect(
      arcPaymentCents({
        baseAcres: 100,
        benchmarkRevenueCentsPerAcre: record.benchmarkCentsPerAcre,
        actualRevenueCentsPerAcre: 50_000,
      }),
    ).toBeGreaterThan(0);
  });

  test('record_arc_benchmark writes the funds seam the Night posting reads', async () => {
    const run = await createRun({ seed: 'arc-benchmark' });
    const yearTwo: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, yearIndex: 2, ticks: 2 * 1460 },
    };
    const result = invokeFinance(yearTwo, 'record_arc_benchmark', {
      crop: 'corn',
      yields: [150, 170, 190],
      priceCentsPerBu: 500,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['benchmarkCentsPerAcre']).toBe(85_000);
    expect(data['historyYears']).toBe(3);
    expect(
      result.state.programsState?.funds?.[arcBenchmarkFundKey('corn')],
    ).toBe(85_000);
    // Olympic averaging needs three years; re-recording replaces old keys.
    const again = invokeFinance(result.state, 'record_arc_benchmark', {
      crop: 'corn',
      yields: [160, 180, 200],
      priceCentsPerBu: 500,
    });
    expect(again.code).toBe('OK');
    const keys = (again.state.programsState?.applications ?? []).filter(
      (entry) => entry.startsWith('arc_base:corn:'),
    );
    expect(keys).toHaveLength(3);
  });

  test('unknown crops are refused', async () => {
    const run = await createRun({ seed: 'arc-unknown' });
    expect(
      invokeFinance(run.state, 'record_arc_benchmark', {
        crop: 'quinoa',
        yields: [100],
        priceCentsPerBu: 500,
      }).code,
    ).toBe('VALIDATION_ERROR');
  });
});

// @lat: [[unit-engine#Engine unit tests#filing audit and counterparty scores]]
describe('filing audit and counterparty scores', () => {
  test('the sweeper applies the schedule hit to the regulator score', async () => {
    const run = await createRun({ seed: 'sweep-score' });
    const { complianceToolEntries } = await import(
      '../../../src/farmbench/tools/registry/compliance.ts'
    );
    const fileReport = complianceToolEntries.find(
      (candidate) => candidate.tool.name === 'file_report',
    );
    if (fileReport === undefined) throw new Error('missing file_report');
    const state = { ...run.state, clock: { ...run.state.clock, day: 140 } };
    const filed = fileReport.tool.invoke(
      state,
      { report_type: 'acreage_report' },
      undefined,
    );
    const before = getCounterpartyReputation(filed.state, 'regulator').score;
    const next = nightTick(filed.state, 200);
    // The violation carries -4; the sweeper's -2 on the same day is suppressed
    // by the per-day dedupe so one filing miss is not charged twice.
    expect(getCounterpartyReputation(next, 'regulator').score).toBe(before - 4);
  });

  test('audit passes clean snapshots and flags drifted ones once', async () => {
    const run = await createRun({ seed: 'audit-filings' });
    expect(auditComplianceFilings(run.state, run.state.clock)).toBe(run.state);
    const clock = { ...run.state.clock, day: 335, phase: 'night' as const };
    const withSnapshot = (
      applications: AnnualNitrogenApplicationRecordFiling['applications'],
    ): FarmState => ({
      ...run.state,
      clock,
      extendedSystems: {
        ...run.state.extendedSystems,
        compliance: {
          filings: 1,
          ...(run.state.extendedSystems?.compliance ?? {}),
          annualNitrogenApplicationRecords: [
            {
              id: 'N-APPLICATIONS-0-1',
              cropYearIndex: 0,
              revision: 1,
              filedAt: { ...run.state.clock },
              applications,
              annualRecordDeadlineEnforcement: 'unconfigured',
            },
          ],
        },
      },
    });
    const clean = auditComplianceFilings(withSnapshot([]), clock);
    expect(
      clean.notices.some((notice) => notice.code === 'COMPLIANCE_AUDIT_PASSED'),
    ).toBe(true);
    expect(
      clean.notices.some(
        (notice) => notice.code === 'COMPLIANCE_AUDIT_FINDING',
      ),
    ).toBe(false);
    expect(clean.ledger).toBe(run.state.ledger);
    expect(clean.programsState?.applications).toContain(
      complianceAuditedKey(0),
    );

    const drifted = auditComplianceFilings(
      withSnapshot([
        {
          workOrderId: 'WO-NITROGEN-0-1',
          completedTick: 400,
          yearIndex: 0,
          day: 100,
          phase: 'morning',
          fieldId: 'F-001',
          productId: 'nitrogen',
          rateLbPerAcre: 100,
          acres: 10,
          quantityLb: 1000,
        },
      ]),
      clock,
    );
    expect(
      drifted.notices.some(
        (notice) => notice.code === 'COMPLIANCE_AUDIT_FINDING',
      ),
    ).toBe(true);
    expect(accountBalanceCents(drifted.ledger, 'fines')).toBeGreaterThan(
      accountBalanceCents(run.state.ledger, 'fines'),
    );
    expect(drifted.programsState?.applications).toContain(
      complianceAuditedKey(0),
    );
    expect(auditComplianceFilings(drifted, clock)).toBe(drifted);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CONSTRUCTION_REVIEW_PENALTY_CENTS).not.toBeAny();
expectTypeOf(RETURNED_PAYMENT_FEE_CENTS).not.toBeAny();
expectTypeOf(TAX_EXTENSION_PREFIX).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(arcBenchmarkFundKey).not.toBeAny();
expectTypeOf(arcPaymentCents).not.toBeAny();
expectTypeOf(auditComplianceFilings).not.toBeAny();
expectTypeOf(commercialDenialOnRecord).not.toBeAny();
expectTypeOf(complianceAuditedKey).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(creditRateBps).not.toBeAny();
expectTypeOf(depreciationScheduleCents).not.toBeAny();
expectTypeOf(financeToolEntries).not.toBeAny();
expectTypeOf(getCounterpartyReputation).not.toBeAny();
expectTypeOf(guaranteePricingCents).not.toBeAny();
expectTypeOf(isCollateralPledged).not.toBeAny();
expectTypeOf(lenderStandingBand).not.toBeAny();
expectTypeOf(lienSaleGuard).not.toBeAny();
expectTypeOf(olympicAverageYield).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(recordArcBenchmark).not.toBeAny();
expectTypeOf(recordConstructionReview).not.toBeAny();
expectTypeOf(supplierHoldOnRecord).not.toBeAny();
expectTypeOf(sweepMmpDeadlines).not.toBeAny();
expectTypeOf(taxFormReadout).not.toBeAny();
