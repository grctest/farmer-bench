/** Acceptance: financed land purchases carry a term loan that a sale retires. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'crp_ready_strip_35';

interface BuyData {
  readonly mortgageCents: number;
  readonly mortgageLoanId: string | null;
  readonly downPaymentCents: number;
  readonly minimumDownPaymentCents: number;
  readonly totalCents: number;
  readonly downPaymentOverridden: boolean;
  readonly ignoredArgs: readonly string[];
}

interface SellData {
  readonly mortgagePayoffCents: number;
  readonly cashProceedsCents: number;
  readonly termLoanIds: readonly string[];
}

function parcel(session: ReturnType<typeof createSession>, id: string) {
  return session.run.state.land.parcels.find(
    (candidate) => candidate.parcelId === id,
  );
}

// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
describe('enhanced land finance', () => {
  test('financed purchase registers a mortgage loan and sale retires it', async () => {
    const session = createSession(
      await createRun({ seed: 'enh-land-finance-roundtrip' }),
    );
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
      financed: true,
    });
    expect(bought.code).toBe('OK');
    const buy = bought.data as BuyData;
    expect(buy.mortgageCents).toBeGreaterThan(0);
    expect(buy.mortgageLoanId).not.toBeNull();
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
    expect(session.run.state.finance.termLoans).toHaveLength(1);
    expect(session.run.state.finance.termLoans?.[0]?.id).toBe(
      buy.mortgageLoanId ?? '',
    );
    expect(session.run.state.finance.termLoans?.[0]?.balanceCents).toBe(
      buy.mortgageCents,
    );
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(
      buy.mortgageCents,
    );

    const cashBefore = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_land', {
      parcelId: PARCEL_ID,
    });
    expect(sold.code).toBe('OK');
    const sale = sold.data as SellData;
    expect(sale.mortgagePayoffCents).toBe(buy.mortgageCents);
    expect(sale.termLoanIds).toEqual([buy.mortgageLoanId ?? '']);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(0);
    expect(session.run.state.finance.termLoans ?? []).toHaveLength(0);
    expect(parcel(session, PARCEL_ID)).toBeUndefined();
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore + sale.cashProceedsCents,
    );
    const nav = computeNav(session.run.state);
    expect(nav.land).toBe(0);
    expect(nav.termLoanDebt).toBe(0);
  });

  test('financing does not change NAV: the mortgage is counted once', async () => {
    const seed = 'enh-land-finance-nav-once';
    const cashSession = createSession(await createRun({ seed }));
    const financedSession = createSession(await createRun({ seed }));
    const cash = await invokeTool(cashSession, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    const financed = await invokeTool(financedSession, 'buy_land', {
      parcelId: PARCEL_ID,
      financed: true,
    });
    expect(cash.code).toBe('OK');
    expect(financed.code).toBe('OK');
    expect(computeNav(financedSession.run.state).total).toBe(
      computeNav(cashSession.run.state).total,
    );
  });

  test('an unfinanced buy creates no term loan or mortgage', async () => {
    const session = createSession(
      await createRun({ seed: 'enh-land-finance-cash' }),
    );
    const termLoanBefore = accountBalanceCents(
      session.run.state.ledger,
      'term_loan',
    );
    const result = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.termLoans ?? []).toHaveLength(0);
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(
      termLoanBefore,
    );
    expect(parcel(session, PARCEL_ID)?.mortgageBalanceCents).toBeUndefined();
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('a below-floor down payment is raised to the LTV floor, not leveraged up', async () => {
    const session = createSession(
      await createRun({ seed: 'enh-land-finance-ltv-floor' }),
    );
    const result = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
      financed: true,
      amountCents: 1,
    });
    expect(result.code).toBe('OK');
    const buy = result.data as BuyData;
    expect(buy.downPaymentOverridden).toBe(true);
    expect(buy.ignoredArgs).toContain('amountCents');
    expect(buy.downPaymentCents).toBe(buy.minimumDownPaymentCents);
    expect(buy.mortgageCents).toBe(
      buy.totalCents - buy.minimumDownPaymentCents,
    );
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('selling a leased parcel still fails without touching debt or land', async () => {
    const session = createSession(
      await createRun({ seed: 'enh-land-finance-leased-sale' }),
    );
    const leased = session.run.state.land.parcels.find(
      (candidate) => candidate.tenure === 'leased',
    );
    expect(leased).toBeDefined();
    const parcelsBefore = session.run.state.land.parcels;
    const loansBefore = session.run.state.finance.termLoans;
    const termLoanBefore = accountBalanceCents(
      session.run.state.ledger,
      'term_loan',
    );
    const result = await invokeTool(session, 'sell_land', {
      parcelId: leased?.parcelId ?? '',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.land.parcels).toBe(parcelsBefore);
    expect(session.run.state.finance.termLoans).toBe(loansBefore);
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(
      termLoanBefore,
    );
  });
});
