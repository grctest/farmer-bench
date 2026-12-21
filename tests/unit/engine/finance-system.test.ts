/** Finance system lease obligations. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  createRun,
  endPhase,
  type FarmRun,
} from '../../../src/farmbench/engine/facade.ts';
import {
  borrowOperatingLine,
  issueTermLoan,
} from '../../../src/farmbench/engine/finance.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { bankruptcyReason } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

/** With cash. */
function withCash(state: FarmState, cashCents: number): FarmState {
  const reductionCents = state.finance.cashCents - cashCents;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test cash reduction',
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

// @lat: [[unit-engine#Engine unit tests#finance system lease obligations]]
describe('finance system lease obligations', () => {
  test('posts each starting lease installment once and renews annually', async () => {
    const run = await createRun({ seed: 'starting-lease-finance' });
    const lease = run.state.leases?.agreements[0];
    if (lease === undefined) {
      throw new TypeError('canonical starting lease is missing');
    }
    const finance = createFinanceSystem();
    const rentAt = (state: FarmState) =>
      accountBalanceCents(state.ledger, 'rent');
    const nightOf = (state: FarmState, yearIndex: number, day: number) => ({
      ...state,
      clock: {
        ...state.clock,
        yearIndex,
        day,
        phase: 'night' as const,
        ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
      },
    });
    // Day 1 Night posts the first installment exactly once.
    const day1 = nightOf(run.state, 0, 1);
    let state = finance.run(day1, { completedClock: day1.clock });
    expect(rentAt(state)).toBe(lease.installments[0]);
    const repeat = finance.run(nightOf(state, 0, 1), {
      completedClock: nightOf(state, 0, 1).clock,
    });
    expect(rentAt(repeat)).toBe(lease.installments[0]);
    // Day 215 posts the second installment.
    const day215 = nightOf(repeat, 0, 215);
    state = finance.run(day215, { completedClock: day215.clock });
    expect(rentAt(state)).toBe(lease.installments[0] + lease.installments[1]);
    // The next year's first installment renews on day 1.
    const nextYear = nightOf(state, 1, 1);
    state = finance.run(nextYear, { completedClock: nextYear.clock });
    expect(rentAt(state)).toBe(
      lease.installments[0] * 2 + lease.installments[1],
    );
  });

  test('does not charge a terminated lease', async () => {
    const run = await createRun({ seed: 'terminated-lease-finance' });
    const agreements = run.state.leases?.agreements ?? [];
    const terminatedRun = {
      ...run,
      state: {
        ...run.state,
        leases: {
          agreements: agreements.map((agreement) => ({
            ...agreement,
            terminated: true,
          })),
        },
      },
    };

    let current: FarmRun = terminatedRun;
    for (let tick = 0; tick < 4; tick += 1) {
      current = endPhase(current);
    }
    expect(accountBalanceCents(current.state.ledger, 'rent')).toBe(0);
  });

  test('accrues owned-land property tax and pays both annual installments', async () => {
    const run = await createRun({ seed: 'property-tax-installments' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('missing starting parcel');
    let state: FarmState = {
      ...run.state,
      land: {
        parcels: [
          {
            ...parcel,
            tenure: 'owned',
            annualRentCents: null,
            marketValueCents: 2_000_000,
          },
        ],
      },
      leases: { agreements: [] },
    };
    const financeSystem = createFinanceSystem();
    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 1, phase: 'night' },
    });
    expect(accountBalanceCents(state.ledger, 'taxes_payable')).toBe(148_000);

    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 31, phase: 'night' },
    });
    expect(accountBalanceCents(state.ledger, 'taxes_payable')).toBe(74_000);

    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 214, phase: 'night' },
    });
    expect(accountBalanceCents(state.ledger, 'taxes_payable')).toBe(0);
    expect(accountBalanceCents(state.ledger, 'taxes')).toBe(148_000);
    assertStateInvariants(state);
  });

  test('services a term loan at maturity when cash is available', async () => {
    const run = await createRun({ seed: 'term-loan-payment' });
    const loaned = issueTermLoan(run.state, {
      id: 'equipment-loan-1',
      balanceCents: 100_000,
      annualInterestBps: 0,
      dueYearIndex: 0,
      dueDay: 2,
    });
    const next = createFinanceSystem().run(loaned, {
      completedClock: { ...loaned.clock, day: 2, phase: 'night' },
    });

    expect(next.finance.termLoans).toEqual([]);
    expect(accountBalanceCents(next.ledger, 'term_loan')).toBe(0);
    expect(next.ledger.postings.at(-1)?.memo).toBe(
      'Term loan repayment equipment-loan-1',
    );
    assertStateInvariants(next);
  });

  test('defaults immediately when a matured term loan cannot be funded', async () => {
    const run = await createRun({ seed: 'term-loan-default' });
    const loaned = issueTermLoan(run.state, {
      id: 'equipment-loan-default',
      balanceCents: 100_000,
      annualInterestBps: 0,
      dueYearIndex: 0,
      dueDay: 2,
    });
    let state = withCash(loaned, 0);
    state = {
      ...state,
      finance: {
        ...state.finance,
        operatingLineCents: 0,
      },
      leases: { agreements: [] },
    };
    state = createFinanceSystem().run(state, {
      completedClock: { ...state.clock, day: 2, phase: 'night' },
    });

    expect(state.finance.defaultedLoanId).toBe('equipment-loan-default');
    expect(bankruptcyReason(state)).toBe('loan_default');
    assertStateInvariants(state);
  });

  test('terminates on an unfundable property-tax installment after credit exhaustion', async () => {
    const run = await createRun({ seed: 'property-tax-payment-failure' });
    const parcel = run.state.land.parcels[0];
    if (parcel === undefined) throw new Error('missing starting parcel');
    let state = withCash(run.state, 0);
    state = {
      ...state,
      land: {
        parcels: [
          {
            ...parcel,
            acres: 3_000,
            tenure: 'owned',
            annualRentCents: null,
            marketValueCents: 100_000_000,
          },
        ],
      },
      leases: { agreements: [] },
      finance: {
        ...state.finance,
        operatingLineCents: 0,
      },
    };
    const financeSystem = createFinanceSystem();
    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 1, phase: 'night' },
    });
    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 31, phase: 'night' },
    });

    expect(state.finance.mandatoryPaymentFailure).toMatchObject({
      kind: 'property_tax',
      day: 31,
    });
    expect(bankruptcyReason(state)).toBe('payment_failure_cascade');
  });

  test('automatically draws available credit to cover a night-time cash deficit', async () => {
    const run = await createRun({ seed: 'auto-overdraft-available' });
    // A deficit is negative cash; a positive balance never triggers a draw.
    const state = withCash(run.state, -5_000);
    const completedClock = { ...state.clock, day: 2, phase: 'night' as const };
    const next = createFinanceSystem().run(state, { completedClock });

    expect(next.finance.cashCents).toBeGreaterThanOrEqual(0);
    expect(next.finance.debtCents).toBeGreaterThan(0);
    expect(accountBalanceCents(next.ledger, 'operating_loan')).toBe(
      next.finance.debtCents,
    );
    expect(next.ledger.postings.at(-1)).toMatchObject({
      day: 2,
      phase: 'night',
      memo: 'Operating line draw',
    });
    assertStateInvariants(next);
  });

  test('allows negative cash after the operating line is exhausted', async () => {
    const run = await createRun({ seed: 'auto-overdraft-exhausted' });
    const borrowed = borrowOperatingLine(
      run.state,
      run.state.finance.operatingLineCents,
    );
    // The line is exhausted, so a real cash deficit stays negative.
    const state = withCash(borrowed, -50_000);
    const completedClock = { ...state.clock, day: 2, phase: 'night' as const };
    const next = createFinanceSystem().run(state, { completedClock });

    expect(next.finance.debtCents).toBeGreaterThanOrEqual(
      state.finance.operatingLineCents,
    );
    expect(next.finance.cashCents).toBeLessThan(0);
    assertStateInvariants(next);
  });

  test('requires five consecutive days below the negative-cash threshold', async () => {
    const run = await createRun({ seed: 'negative-cash-bankruptcy-window' });
    // A real draw keeps debt and the operating-line ledger consistent.
    const borrowed = borrowOperatingLine(
      run.state,
      run.state.finance.operatingLineCents,
    );
    let state = withCash(borrowed, -200_000);
    const financeSystem = createFinanceSystem();

    for (let day = 2; day <= 5; day += 1) {
      state = financeSystem.run(state, {
        completedClock: { ...state.clock, day, phase: 'night' },
      });
      expect(bankruptcyReason(state)).toBeNull();
    }
    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 6, phase: 'night' },
    });

    expect(state.finance.negativeCashDays).toBe(5);
    expect(bankruptcyReason(state)).toBe('persistent_negative_cash');
  });

  test('requires three consecutive insolvent nights', async () => {
    const run = await createRun({ seed: 'insolvency-bankruptcy-window' });
    // Debt is the NAV authority and must equal the operating-line ledger:
    // book a matching loss so the farm is genuinely insolvent without minting
    // spendable cash.
    const insolventDebtCents = 100_000_000;
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Insolvency window test debt',
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: insolventDebtCents,
        },
        {
          accountId: 'operating_loan',
          direction: 'credit',
          amountCents: insolventDebtCents,
        },
      ],
    );
    let state = {
      ...run.state,
      ledger,
      finance: { ...run.state.finance, debtCents: insolventDebtCents },
    };
    const financeSystem = createFinanceSystem();

    for (let day = 2; day <= 3; day += 1) {
      state = financeSystem.run(state, {
        completedClock: { ...state.clock, day, phase: 'night' },
      });
      expect(bankruptcyReason(state)).toBeNull();
    }
    state = financeSystem.run(state, {
      completedClock: { ...state.clock, day: 4, phase: 'night' },
    });

    expect(state.finance.insolventDays).toBe(3);
    expect(bankruptcyReason(state)).toBe('insolvent');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(bankruptcyReason).not.toBeAny();
expectTypeOf(borrowOperatingLine).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(issueTermLoan).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
