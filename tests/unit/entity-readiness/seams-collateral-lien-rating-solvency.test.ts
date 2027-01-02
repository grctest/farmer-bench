/**
 * Entity-readiness regressions for the collateral-lien-rating-solvency seam
 * (prompt_results/entity-readiness/seams/collateral-lien-rating-solvency).
 *
 * F2: operating-line draws must honor the credit rating (D = no new credit).
 * F3: a C band must price strictly worse than A/B (limit and spread) and a D
 *     rating must carry its own premium instead of being mapped onto C.
 * F4: "at the line" must require an actual line (operatingLineCents > 0).
 */
import { describe, expect, test } from 'bun:test';
import { CALIBRATED_LENDERS } from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  applyOverdraftDistress,
  CREDIT_RATING_PREFIX,
} from '../../../src/farmbench/engine/credit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  interestAccrualNight,
  operatingLineRateBps,
} from '../../../src/farmbench/engine/finance/lending-night.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import {
  issueTermLoan,
  serviceDueTermLoans,
} from '../../../src/farmbench/engine/finance.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import {
  LENDER_BAND_TERMS,
  LENDER_PACKAGE_DOCUMENTS,
  lenderPackageStatus,
  lenderStandingBand,
  operatingLineDrawCeilingCents,
  operatingLineLimit,
  rolloverOperatingLine,
} from '../../../src/farmbench/engine/lender.ts';
import { bankruptcyReason } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#finance-operating-line]]

function withRating(
  state: FarmState,
  rating: 'A' | 'B' | 'C' | 'D',
): FarmState {
  const applications = (state.programsState?.applications ?? []).filter(
    (entry) => !entry.startsWith(CREDIT_RATING_PREFIX),
  );
  return {
    ...state,
    programsState: {
      applications: [...applications, `${CREDIT_RATING_PREFIX}${rating}`],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withCash(state: FarmState, cashCents: number): FarmState {
  const reductionCents = state.finance.cashCents - cashCents;
  if (reductionCents === 0) return state;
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
  return { ...state, ledger, finance: { ...state.finance, cashCents } };
}

function nightContext(state: FarmState): FinanceNightContext {
  return {
    clock: { ...state.clock, phase: 'night' },
    seed: 'seam-collateral-lien-rating-solvency',
    inspectionProbability: 0.1,
  };
}

function clockAt(state: FarmState, day: number, yearIndex = 0): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      yearIndex,
      phase: 'morning',
      ticks: (yearIndex * 365 + day - 1) * 4,
    },
  };
}

function completePackageState(state: FarmState, yearIndex: number): FarmState {
  const documents = LENDER_PACKAGE_DOCUMENTS.map((document) =>
    document === 'cash_flow_projection'
      ? `lender_doc:${yearIndex}:cash_flow_projection:TEST-ACCOUNTANT`
      : `lender_doc:${yearIndex}:${document}`,
  );
  return {
    ...state,
    programsState: {
      applications: [...documents],
      funds: {
        ...(state.programsState?.funds ?? {}),
        [`lender_filed_day:${yearIndex}`]: 10,
      },
    },
  };
}

describe('F3 a C band prices strictly worse than A/B', () => {
  test('band terms are monotonic on limit and spread', () => {
    expect(LENDER_BAND_TERMS.STABLE.limitPct).toBeLessThan(
      LENDER_BAND_TERMS.STRONG.limitPct,
    );
    expect(LENDER_BAND_TERMS.STABLE.spreadPts).toBeGreaterThan(
      LENDER_BAND_TERMS.STRONG.spreadPts,
    );
    expect(LENDER_BAND_TERMS.RESTRICTED.spreadPts).toBeGreaterThan(
      LENDER_BAND_TERMS.STABLE.spreadPts,
    );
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
        packageComplete: true,
        rating: 'A',
      }),
    ).toBe('STRONG');
  });

  test('operatingLineLimit prices C worse than A on identical finances', () => {
    const complete = lenderPackageStatus([...LENDER_PACKAGE_DOCUMENTS]);
    const strong = operatingLineLimit(1_000_000, 600_000, complete, 'STRONG');
    const stable = operatingLineLimit(1_000_000, 600_000, complete, 'STABLE');
    expect(stable.limitCents).toBeLessThan(strong.limitCents);
    expect(stable.spreadPts).toBeGreaterThan(strong.spreadPts);
  });

  test('the D rate is distinct from and above the C rate', async () => {
    const run = await createRun({ seed: 'f3-d-rate' });
    const rateA = operatingLineRateBps(withRating(run.state, 'A'));
    const rateC = operatingLineRateBps(withRating(run.state, 'C'));
    const rateD = operatingLineRateBps(withRating(run.state, 'D'));
    expect(rateA).toBeLessThan(rateC);
    expect(rateC).toBeLessThan(rateD);
    expect(rateD).toBeLessThanOrEqual(
      Math.round(CALIBRATED_LENDERS.commercialOperating.crisisMaxRatePct * 100),
    );
  });
});

describe('F2 a D rating removes operating-line draw headroom', () => {
  test('operatingLineDrawCeilingCents yields zero headroom at D', async () => {
    const run = await createRun({ seed: 'f2-ceiling' });
    const base = {
      ...run.state,
      finance: { ...run.state.finance, operatingLineCents: 1_000_000 },
    };
    expect(
      operatingLineDrawCeilingCents(withRating(base, 'B')),
    ).toBeGreaterThan(base.finance.debtCents);
    expect(operatingLineDrawCeilingCents(withRating(base, 'D'))).toBe(
      base.finance.debtCents,
    );
  });

  test('the Night auto-draw leaves a D-rated overdraft uncovered', async () => {
    const run = await createRun({ seed: 'f2-night' });
    const lined = {
      ...run.state,
      finance: { ...run.state.finance, operatingLineCents: 1_000_000 },
    };
    const overdrawn = withCash(lined, -250_000);
    const drawable = interestAccrualNight(
      withRating(overdrawn, 'B'),
      nightContext(overdrawn),
    );
    expect(drawable.finance.debtCents).toBeGreaterThan(0);

    const blocked = interestAccrualNight(
      withRating(overdrawn, 'D'),
      nightContext(overdrawn),
    );
    expect(blocked.finance.debtCents).toBe(overdrawn.finance.debtCents);
    expect(blocked.finance.cashCents).toBeLessThan(0);
  });

  test('the term-loan auto-borrow cannot draw at D', async () => {
    const run = await createRun({ seed: 'f2-term' });
    const early = clockAt(run.state, 1);
    const issued = issueTermLoan(
      {
        ...early,
        finance: { ...early.finance, operatingLineCents: 1_000_000 },
      },
      {
        id: 'TERM-SEAM-F2',
        balanceCents: 500_000,
        annualInterestBps: 500,
        dueYearIndex: 0,
        dueDay: 10,
      },
    );
    const due = clockAt(issued, 20);
    const broke = withCash(due, 0);

    const paid = serviceDueTermLoans(withRating(broke, 'B'));
    expect(paid.finance.defaultedLoanId).toBeUndefined();

    const defaulted = serviceDueTermLoans(withRating(broke, 'D'));
    expect(defaulted.finance.defaultedLoanId).toBe('TERM-SEAM-F2');
  });

  test('a D rating blocks restoring a pre-freeze line at rollover', async () => {
    const run = await createRun({ seed: 'f2-rollover' });
    const preFreeze = 2_000_000;
    const frozenState: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, operatingLineCents: 1_000_000 },
      programsState: {
        applications: [],
        funds: { 'operating_line_pre_freeze:0': preFreeze },
      },
    };
    const packaged = completePackageState(frozenState, 1);
    const atRollover = clockAt(packaged, 275, 1);

    const restored = rolloverOperatingLine(
      withRating(atRollover, 'B'),
      atRollover.clock,
    );
    expect(restored.finance.operatingLineCents).toBe(preFreeze);

    const blocked = rolloverOperatingLine(
      withRating(atRollover, 'D'),
      atRollover.clock,
    );
    expect(blocked.finance.operatingLineCents).toBe(1_000_000);
  });
});

describe('F4 "at the line" requires an actual line', () => {
  test('a zero-line overdraft does not trigger distress or persistent_negative_cash', async () => {
    const run = await createRun({ seed: 'f4-zero-line' });
    const noLine: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        operatingLineCents: 0,
        debtCents: 0,
        overdraftDays: 6,
        negativeCashDays: 6,
        insolventDays: 0,
      },
    };
    const cashNegative = withCash(noLine, -250_000);
    const after = applyOverdraftDistress(cashNegative, cashNegative.clock);
    expect(after).toBe(cashNegative);
    expect(
      (after.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('distress_fee:'),
      ),
    ).toBe(false);
    expect(bankruptcyReason(cashNegative)).not.toBe('persistent_negative_cash');
  });

  test('a real line still fires the distress fee and terminal reason', async () => {
    const run = await createRun({ seed: 'f4-real-line' });
    const lined: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        operatingLineCents: 5_000_000,
        debtCents: 5_000_000,
        overdraftDays: 3,
        negativeCashDays: 5,
        insolventDays: 0,
      },
    };
    const cashNegative = withCash(lined, -250_000);
    const after = applyOverdraftDistress(cashNegative, cashNegative.clock);
    expect(
      (after.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('distress_fee:'),
      ),
    ).toBe(true);
    expect(bankruptcyReason(after)).toBe('persistent_negative_cash');
  });
});
