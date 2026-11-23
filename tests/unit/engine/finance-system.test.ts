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
    let run = await createRun({ seed: 'starting-lease-finance' });
    const lease = run.state.leases?.agreements[0];
    if (lease === undefined) {
      throw new TypeError('canonical starting lease is missing');
    }

    for (let tick = 0; tick < 4; tick += 1) {
      run = endPhase(run);
    }
    expect(accountBalanceCents(run.state.ledger, 'rent')).toBe(
      lease.installments[0],
    );

    for (let tick = 0; tick < 4; tick += 1) {
      run = endPhase(run);
    }
    expect(accountBalanceCents(run.state.ledger, 'rent')).toBe(
      lease.installments[0],
    );

    for (let tick = 0; tick < 363 * 4; tick += 1) {
      run = endPhase(run);
    }
    expect(run.state.clock).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: 1460,
    });
    expect(accountBalanceCents(run.state.ledger, 'rent')).toBe(
      lease.installments[0] + lease.installments[1],
    );

    for (let tick = 0; tick < 4; tick += 1) {
      run = endPhase(run);
    }
    expect(accountBalanceCents(run.state.ledger, 'rent')).toBe(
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
      finance: {
        ...run.state.finance,
        householdDrawCentsPerMonth: 0,
      },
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
        householdDrawCentsPerMonth: 0,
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
        householdDrawCentsPerMonth: 0,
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
    const funded = {
      ...run.state,
      finance: { ...run.state.finance, householdDrawCentsPerMonth: 300_000 },
    };
    const state = withCash(funded, 5_000);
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
    const funded = {
      ...run.state,
      finance: { ...run.state.finance, householdDrawCentsPerMonth: 300_000 },
    };
    const borrowed = borrowOperatingLine(
      funded,
      funded.finance.operatingLineCents,
    );
    const state = withCash(borrowed, 5_000);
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
    let state = withCash(run.state, -200_000);
    state = {
      ...state,
      finance: {
        ...state.finance,
        debtCents: state.finance.operatingLineCents,
      },
    };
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
    let state = {
      ...run.state,
      finance: { ...run.state.finance, debtCents: 100_000_000 },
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
