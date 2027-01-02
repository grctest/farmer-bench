/** Finance Night wiring: emergency micro-loans, overdraft distress, covenants, rollover, underpayment. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS,
  EMERGENCY_MICRO_LOAN_PREFIX,
  emergencyMicroLoanInterestCents,
} from '../../../src/farmbench/engine/credit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { borrowOperatingLine } from '../../../src/farmbench/engine/finance.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  lenderFiledDocuments,
  lienSaleGuard,
} from '../../../src/farmbench/engine/lender.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TAX_FILING_WINDOW_START_DAY } from '../../../src/farmbench/engine/tax.ts';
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
    { completedClock: clock, seed: 'finance-night-harness' },
  );
}

/** Returns state with the given applications seam. */
function withApps(
  state: FarmState,
  applications: readonly string[],
  funds: Record<string, number> = {},
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: { ...(state.programsState?.funds ?? {}), ...funds },
    },
  };
}

/** Drives cash through the ledger so Night postings preserve it. */
function withCash(state: FarmState, cashCents: number): FarmState {
  const reductionCents = state.finance.cashCents - cashCents;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test cash adjustment',
    [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: reductionCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: reductionCents },
    ],
  );
  return {
    ...state,
    finance: { ...state.finance, cashCents },
    ledger,
  };
}

/** Invokes a finance tool by name. */
function invokeFinance(state: FarmState, name: string, args: unknown) {
  const entry = financeToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing finance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

// @lat: [[unit-engine#Engine unit tests#emergency micro-loan tool and Night accrual]]
describe('emergency micro-loan tool and Night accrual', () => {
  test('caps the draw at $5k and issues a term loan carrying the annual equivalent', async () => {
    const run = await createRun({ seed: 'emergency-micro-tool' });
    const distressed: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, negativeCashDays: 1 },
    };
    const result = invokeFinance(distressed, 'request_emergency_micro', {
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['drawnCents']).toBe(500_000);
    expect(data['cappedCents']).toBe(500_000);
    const loan = result.state.finance.termLoans?.find((candidate) =>
      candidate.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX),
    );
    expect(loan?.balanceCents).toBe(500_000);
    // The disclosed annual equivalent replaces the old zero-rate row, but the
    // daily annual-rate accrual skips micro loans so the flat period charge is
    // the only interest path.
    expect(loan?.annualInterestBps).toBe(EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS);
    expect(accountBalanceCents(result.state.ledger, 'term_loan')).toBe(500_000);
  });

  test('rejects non-positive draws', async () => {
    const run = await createRun({ seed: 'emergency-micro-invalid' });
    expect(
      invokeFinance(run.state, 'request_emergency_micro', { amountCents: 0 })
        .code,
    ).toBe('VALIDATION_ERROR');
  });

  test('Night accrues principal * 8% per period to term_loan/interest', async () => {
    const run = await createRun({ seed: 'emergency-micro-accrual' });
    const distressed: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, negativeCashDays: 1 },
    };
    const drawn = invokeFinance(distressed, 'request_emergency_micro', {
      amountCents: 500_000,
    });
    const interestBefore = accountBalanceCents(drawn.state.ledger, 'interest');
    const expected = emergencyMicroLoanInterestCents(500_000, 1);
    expect(expected).toBe(40_000);
    // A flat period charge is applied once at the maturity boundary, not on
    // every Night inside the same 10-day period.
    const early = nightTick(drawn.state, 5);
    expect(accountBalanceCents(early.ledger, 'interest')).toBe(interestBefore);
    const next = nightTick(drawn.state, 11);
    expect(accountBalanceCents(next.ledger, 'interest')).toBe(
      interestBefore + expected,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#overdraft-to-distress gate]]
describe('overdraft-to-distress gate', () => {
  test('posts a distress fee and downgrades the rating after N days', async () => {
    const run = await createRun({ seed: 'overdraft-distress' });
    // Cash is ledger-derived at Night, so the overdraft rides the ledger; a
    // real draw keeps debt and the operating-line ledger consistent.
    const drawn = borrowOperatingLine(
      run.state,
      run.state.finance.operatingLineCents,
    );
    const negative = withCash(drawn, -300_000);
    const overdrawn: FarmState = {
      ...negative,
      finance: {
        ...negative.finance,
        negativeCashDays: 3,
        overdraftDays: 3,
      },
    };
    const finesBefore = accountBalanceCents(overdrawn.ledger, 'fines');
    const next = nightTick(withApps(overdrawn, []), 60);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(
      finesBefore + 10_000,
    );
    expect(
      next.notices.some((notice) => notice.code === 'OVERDRAFT_DISTRESS'),
    ).toBe(true);
    expect(
      (next.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('credit_rating:C'),
      ),
    ).toBe(true);
  });

  test('stays quiet without the cash<0 and debt>=line conjunction', async () => {
    const run = await createRun({ seed: 'overdraft-quiet' });
    const calm: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: 100_000,
        negativeCashDays: 10,
      },
    };
    const finesBefore = accountBalanceCents(calm.ledger, 'fines');
    const next = nightTick(calm, 60);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(finesBefore);
    expect(
      next.notices.some((notice) => notice.code === 'OVERDRAFT_DISTRESS'),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#lender covenant check and rollover]]
describe('lender covenant check and rollover', () => {
  test('waives a first breach with a fee, spread step-up and cure deadline', async () => {
    const run = await createRun({ seed: 'covenant-waiver' });
    // No insurance on file keeps insurance_maintained breached; lender docs
    // open the review relationship.
    const seeded = withApps(run.state, [
      'lender_doc:balance_sheet',
      'lender_doc:cash_flow_projection',
      'lender_doc:prior_year_tax_return',
      'lender_doc:insurance_proof',
      'lender_doc:lease_copies',
      'lender_doc:crop_plan',
    ]);
    const feesBefore = accountBalanceCents(seeded.ledger, 'professional_fees');
    const next = nightTick(seeded, 306);
    expect(accountBalanceCents(next.ledger, 'professional_fees')).toBe(
      feesBefore + 25_000,
    );
    expect(next.programsState?.funds?.['lender_spread_step_up_pts']).toBe(1);
    expect(
      (next.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('covenant_waiver:0'),
      ),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'COVENANT_WAIVER'),
    ).toBe(true);
  });

  test('defaults an uncured breach past the cure deadline', async () => {
    const run = await createRun({ seed: 'covenant-default' });
    const seeded = withApps(run.state, [
      'lender_doc:balance_sheet',
      'lender_doc:cash_flow_projection',
      'lender_doc:prior_year_tax_return',
      'lender_doc:insurance_proof',
      'lender_doc:lease_copies',
      'lender_doc:crop_plan',
      'covenant_waiver:0',
    ]);
    const waived = nightTick(seeded, 306);
    const next = nightTick(waived, 314);
    expect(
      (next.programsState?.applications ?? []).some((key) =>
        key.startsWith('covenant_default:'),
      ),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'COVENANT_DEFAULT'),
    ).toBe(true);
  });

  test('checks covenants even without a filed lender package', async () => {
    const run = await createRun({ seed: 'covenant-skipped' });
    // LEND-20 gates covenant pricing on real lender exposure; a drawn line
    // supplies that exposure without any filed package.
    const borrowed = borrowOperatingLine(run.state, 50_000);
    const feesBefore = accountBalanceCents(
      borrowed.ledger,
      'professional_fees',
    );
    const next = nightTick(borrowed, 306);
    expect(
      accountBalanceCents(next.ledger, 'professional_fees'),
    ).toBeGreaterThan(feesBefore);
  });

  test('freezes the operating line on a failed day-275 rollover', async () => {
    const run = await createRun({ seed: 'rollover-freeze' });
    // A real draw keeps debt and the operating-line ledger consistent; the
    // line is then set to the test's smaller cap.
    const borrowed = borrowOperatingLine(run.state, 50_000);
    const seeded: FarmState = {
      ...withApps(borrowed, ['lender_doc:balance_sheet']),
      finance: {
        ...borrowed.finance,
        operatingLineCents: 200_000,
      },
    };
    const next = nightTick(seeded, 275);
    // Nightly interest accrues onto debt first; the freeze caps the line
    // at that debt so the farm repays from sales.
    expect(next.finance.operatingLineCents).toBe(next.finance.debtCents);
    expect(
      (next.programsState?.applications ?? []).includes('line_frozen:0'),
    ).toBe(true);
    expect(
      next.notices.some((notice) => notice.code === 'OPERATING_LINE_FROZEN'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#tax underpayment penalty at Night]]
describe('tax underpayment penalty at Night', () => {
  test('posts the penalty for a filed return with an estimated shortfall', async () => {
    const run = await createRun({ seed: 'underpayment-tool' });
    const withIncome = {
      ...run.state,
      clock: { ...run.state.clock, day: TAX_FILING_WINDOW_START_DAY },
      ledger: postLedgerEntry(run.state.ledger, run.state.clock, 'crop sale', [
        {
          accountId: 'crop_sales',
          direction: 'credit',
          amountCents: 1_000_000,
        },
        { accountId: 'cash', direction: 'debit', amountCents: 1_000_000 },
      ]),
    };
    const filed = invokeFinance(withIncome, 'file_tax_return', {
      incomeCents: 1_000_000,
      deductionsCents: 0,
      assetCostCents: 120_000,
      usefulLifeYears: 10,
      expensingEligibleCents: 50_000,
      expensingLimitCents: 30_000,
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as Record<string, unknown>;
    expect(data['depreciationCents']).toBe(0);
    expect(data['expensingCents']).toBe(0);
    expect(data['violations']).toContain('BASIS_NOT_RECORDED');
    const taxesBefore = accountBalanceCents(filed.state.ledger, 'taxes');
    const next = nightTick(filed.state, 320);
    expect(accountBalanceCents(next.ledger, 'taxes')).toBeGreaterThan(
      taxesBefore,
    );
    expect(
      next.notices.some((notice) => notice.code === 'UNDERPAYMENT_PENALTY'),
    ).toBe(true);
    // Penalty posts exactly once.
    const again = nightTick(next, 321);
    expect(accountBalanceCents(again.ledger, 'taxes')).toBe(
      accountBalanceCents(next.ledger, 'taxes'),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#night finance settlement order]]
describe('Night finance settlement order', () => {
  test('covenants observe inventory carry posted later in the Night', async () => {
    const run = await createRun({ seed: 'covenant-after-inventory-carry' });
    const carried = withCash(
      {
        ...run.state,
        supplyShocks: {
          records: [
            {
              id: 'SHOCK-CARRY',
              shockId: 'parts-rush',
              category: 'parts',
              status: 'active',
              startedYearIndex: 0,
              startedDay: 1,
              expiresYearIndex: 0,
              expiresDay: 30,
              severity: 1,
              priceMultiplier: 1,
            },
          ],
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
        },
        inventory: [
          {
            id: 'LOT-CARRY',
            productId: 'corn',
            quantity: 10_000,
            unit: 'bu',
            valueCents: 1_000_000_000,
          },
        ],
      },
      -150_000,
    );
    const crafted: FarmState = {
      ...carried,
      finance: {
        ...carried.finance,
        operatingLineCents: 0,
        debtCents: 0,
      },
    };
    const next = nightTick(crafted, 10);
    expect(next.finance.cashCents).toBeLessThan(-200_000);
    expect(next.finance.negativeCashDays).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#lender seam codecs]]
describe('lender seam codecs', () => {
  test('lien guard allows unpledged sales and blocks pledged ones', () => {
    expect(lienSaleGuard([], 'LOT-1').allowed).toBe(true);
    const pledged = lienSaleGuard(['collateral_pledge:LOT-1'], 'LOT-1');
    expect(pledged).toMatchObject({
      allowed: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
    });
    expect(
      lienSaleGuard(['collateral_pledge:LOT-1', 'lien_release:LOT-1'], 'LOT-1')
        .allowed,
    ).toBe(true);
  });

  test('reads filed lender documents from the applications seam', () => {
    expect(
      lenderFiledDocuments(['lender_doc:balance_sheet', 'crp:P-1']),
    ).toEqual(['balance_sheet']);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(EMERGENCY_MICRO_LOAN_PREFIX).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(emergencyMicroLoanInterestCents).not.toBeAny();
expectTypeOf(financeToolEntries).not.toBeAny();
expectTypeOf(lenderFiledDocuments).not.toBeAny();
expectTypeOf(lienSaleGuard).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
