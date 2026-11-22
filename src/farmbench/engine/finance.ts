/** Implements farm finance actions such as borrowing, repayment, and cash management. */
import { compareCodeUnits } from '../core/canonical.ts';
import type { SimClock } from './clock.ts';
import {
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_LOAN_PREFIX,
  CREDIT_PRODUCT_TERM_DAYS,
  type CreditProduct,
  creditAbsoluteDay,
  creditDisbursementRateKey,
  creditRateBps,
  creditYearAndDay,
  DEFAULT_PRIME_PCT,
  EMERGENCY_MICRO_LOAN_PREFIX,
  emergencyMicroLoanInterestCents,
  isCreditProduct,
  pledgedCollateralHeadroomCents,
} from './credit.ts';
import { applyEffects } from './effects.ts';
import {
  COLLATERAL_PLEDGE_PENDING_PREFIX,
  isCollateralPledged,
  pendingPledgeFor,
  recordCollateralPledge,
} from './lender.ts';
import type { FarmState, TermLoanState } from './state/types.ts';

// @lat: [[finance#Finance and capital#Credit and debt]]
/** Borrows against the operating line and posts the cash/debt entries. */
export function borrowOperatingLine(
  state: FarmState,
  amountCents: number,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  if (amountCents <= 0) {
    throw new RangeError('borrow amount must be positive');
  }
  const headroomCents = pledgedCollateralHeadroomCents(
    state.programsState?.funds,
  );
  if (
    state.finance.debtCents + amountCents >
    state.finance.operatingLineCents + headroomCents
  ) {
    throw new RangeError('borrow amount exceeds the operating line');
  }
  const posted = applyEffects(
    state,
    [
      {
        type: 'post',
        memo: 'Operating line draw',
        entries: [
          { accountId: 'cash', direction: 'debit', amountCents },
          { accountId: 'operating_loan', direction: 'credit', amountCents },
        ],
      },
    ],
    postingClock,
  );
  return {
    ...posted,
    finance: {
      ...posted.finance,
      debtCents: state.finance.debtCents + amountCents,
    },
  };
}

/** Synchronizes debt records with the current finance state. */
export function syncDebt(state: FarmState, debtCents: number): FarmState {
  return { ...state, finance: { ...state.finance, debtCents } };
}

/** Repays operating-line principal. */
export function repayOperatingLine(
  state: FarmState,
  amountCents: number,
): FarmState {
  if (amountCents <= 0) {
    throw new RangeError('repayment amount must be positive');
  }
  const payment = Math.min(amountCents, state.finance.debtCents);
  const posted = applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        debtCents: state.finance.debtCents - payment,
      },
    },
    [
      {
        type: 'post',
        memo: 'Operating line repayment',
        entries: [
          {
            accountId: 'operating_loan',
            direction: 'debit',
            amountCents: payment,
          },
          { accountId: 'cash', direction: 'credit', amountCents: payment },
        ],
      },
    ],
  );
  return {
    ...posted,
    finance: {
      ...posted.finance,
      debtCents: state.finance.debtCents - payment,
    },
  };
}

/** Accrues interest on outstanding debt. */
export function accrueInterest(
  state: FarmState,
  annualRateBps: number,
  days: number,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  if (state.finance.debtCents <= 0) {
    return state;
  }
  const interestCents = Math.round(
    (state.finance.debtCents * annualRateBps * days) / (10000 * 365),
  );
  if (interestCents <= 0) {
    return state;
  }
  return applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        debtCents: state.finance.debtCents + interestCents,
      },
    },
    [
      {
        type: 'post',
        memo: 'Interest accrual',
        entries: [
          {
            accountId: 'interest',
            direction: 'debit',
            amountCents: interestCents,
          },
          {
            accountId: 'accrued_interest',
            direction: 'credit',
            amountCents: interestCents,
          },
        ],
      },
    ],
    postingClock,
  );
}

/** Issues a term loan with explicit terms and balanced cash/liability entries. */
export function issueTermLoan(
  state: FarmState,
  loan: TermLoanState,
): FarmState {
  if (
    loan.id.length === 0 ||
    !Number.isSafeInteger(loan.balanceCents) ||
    loan.balanceCents <= 0 ||
    !Number.isSafeInteger(loan.annualInterestBps) ||
    loan.annualInterestBps < 0 ||
    !Number.isSafeInteger(loan.dueYearIndex) ||
    loan.dueYearIndex < state.clock.yearIndex ||
    !Number.isSafeInteger(loan.dueDay) ||
    loan.dueDay < 1 ||
    loan.dueDay > 365 ||
    (loan.dueYearIndex === state.clock.yearIndex &&
      loan.dueDay <= state.clock.day)
  ) {
    throw new RangeError('term loan terms are invalid or already due');
  }
  if ((state.finance.termLoans ?? []).some((item) => item.id === loan.id)) {
    throw new TypeError(`term loan ${loan.id} already exists`);
  }
  const next = applyEffects(
    {
      ...state,
      finance: {
        ...state.finance,
        termLoans: [...(state.finance.termLoans ?? []), { ...loan }],
      },
    },
    [
      {
        type: 'post',
        memo: `Term loan issued ${loan.id}`,
        entries: [
          {
            accountId: 'cash',
            direction: 'debit',
            amountCents: loan.balanceCents,
          },
          {
            accountId: 'term_loan',
            direction: 'credit',
            amountCents: loan.balanceCents,
          },
        ],
      },
    ],
  );
  return next;
}

/** Capitalizes one night's interest on each outstanding term loan. */
export function accrueTermLoanInterest(
  state: FarmState,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  const loans = state.finance.termLoans ?? [];
  const updatedLoans: TermLoanState[] = [];
  const entries = [];
  let totalInterestCents = 0;
  for (const loan of loans) {
    const interestCents = Math.round(
      (loan.balanceCents * loan.annualInterestBps) / (10000 * 365),
    );
    updatedLoans.push({
      ...loan,
      balanceCents: loan.balanceCents + interestCents,
    });
    if (interestCents > 0) {
      totalInterestCents += interestCents;
    }
  }
  if (totalInterestCents === 0) {
    return state;
  }
  entries.push(
    {
      accountId: 'interest',
      direction: 'debit' as const,
      amountCents: totalInterestCents,
    },
    {
      accountId: 'term_loan',
      direction: 'credit' as const,
      amountCents: totalInterestCents,
    },
  );
  const next = applyEffects(
    {
      ...state,
      finance: { ...state.finance, termLoans: updatedLoans },
    },
    [
      {
        type: 'post',
        memo: 'Term loan interest accrual',
        entries,
      },
    ],
    postingClock,
  );
  return next;
}

/** Accrues the flat per-period charge on emergency micro-loan draws. */
export function accrueEmergencyMicroInterest(
  state: FarmState,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  const loans = state.finance.termLoans ?? [];
  if (!loans.some((loan) => loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX))) {
    return state;
  }
  const updatedLoans: TermLoanState[] = [];
  let totalInterestCents = 0;
  for (const loan of loans) {
    if (!loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) {
      updatedLoans.push(loan);
      continue;
    }
    // A flat period charge applies once per 10-day period, not once per Night.
    // The draw tool records the starting day so a loan cannot be compounded
    // by repeated Night passes inside the same period.
    const absoluteDay = postingClock.yearIndex * 365 + postingClock.day;
    const chargedThrough =
      loan.microInterestChargedThroughDay ??
      loan.dueYearIndex * 365 + loan.dueDay - 10;
    if (absoluteDay < chargedThrough + 10) {
      updatedLoans.push(loan);
      continue;
    }
    const interestCents = emergencyMicroLoanInterestCents(loan.balanceCents, 1);
    updatedLoans.push({
      ...loan,
      balanceCents: loan.balanceCents + interestCents,
      microInterestChargedThroughDay: absoluteDay,
    });
    totalInterestCents += interestCents;
  }
  if (totalInterestCents === 0) {
    return state;
  }
  const next = applyEffects(
    {
      ...state,
      finance: { ...state.finance, termLoans: updatedLoans },
    },
    [
      {
        type: 'post',
        memo: 'Emergency micro-loan period charge',
        entries: [
          {
            accountId: 'interest',
            direction: 'debit',
            amountCents: totalInterestCents,
          },
          {
            accountId: 'term_loan',
            direction: 'credit',
            amountCents: totalInterestCents,
          },
        ],
      },
    ],
    postingClock,
  );
  return next;
}

/** Pays matured term loans from cash and available operating credit. */
export function serviceDueTermLoans(
  state: FarmState,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  let next = state;
  const dueLoans = [...(state.finance.termLoans ?? [])].sort(
    (left, right) =>
      left.dueYearIndex - right.dueYearIndex ||
      left.dueDay - right.dueDay ||
      compareCodeUnits(left.id, right.id),
  );
  for (const loan of dueLoans) {
    if (
      loan.dueYearIndex > postingClock.yearIndex ||
      (loan.dueYearIndex === postingClock.yearIndex &&
        loan.dueDay > postingClock.day)
    ) {
      continue;
    }
    const requiredDrawCents = Math.max(
      0,
      loan.balanceCents - next.finance.cashCents,
    );
    const availableCreditCents = Math.max(
      0,
      next.finance.operatingLineCents - next.finance.debtCents,
    );
    if (requiredDrawCents > 0 && availableCreditCents > 0) {
      next = borrowOperatingLine(
        next,
        Math.min(requiredDrawCents, availableCreditCents),
        postingClock,
      );
    }
    if (next.finance.cashCents < loan.balanceCents) {
      return {
        ...next,
        finance: { ...next.finance, defaultedLoanId: loan.id },
      };
    }
    const remainingLoans = (next.finance.termLoans ?? []).filter(
      (item) => item.id !== loan.id,
    );
    next = applyEffects(
      {
        ...next,
        finance: { ...next.finance, termLoans: remainingLoans },
      },
      [
        {
          type: 'post',
          memo: `Term loan repayment ${loan.id}`,
          entries: [
            {
              accountId: 'term_loan',
              direction: 'debit',
              amountCents: loan.balanceCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: loan.balanceCents,
            },
          ],
        },
      ],
      postingClock,
    );
  }
  return next;
}

/**
 * Settles due approved-credit disbursements: each due credit_disbursement
 * issues a per-product term loan at its approved rate (per-product Night
 * accrual prices it from there via accrueTermLoanInterest). An optional
 * collateral id recorded at approval pledges the borrowing base alongside
 * the loan. Unknown products fall back to a one-year term so the seam can
 * never stick.
 */
export function settleDueCreditDisbursements(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === CREDIT_DISBURSEMENT_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day &&
      (item.amountCents ?? 0) > 0,
  );
  if (due.length === 0) return state;
  let next = state;
  for (const item of due) {
    const amountCents = item.amountCents ?? 0;
    const rawProduct = item.productId ?? '';
    const product: CreditProduct = isCreditProduct(rawProduct)
      ? rawProduct
      : 'operating_line';
    const termDays = CREDIT_PRODUCT_TERM_DAYS[product] ?? 365;
    const funds = next.programsState?.funds ?? {};
    const storedRate = funds[creditDisbursementRateKey(item.id)];
    const annualInterestBps =
      storedRate !== undefined &&
      Number.isSafeInteger(storedRate) &&
      storedRate >= 0
        ? storedRate
        : creditRateBps(product, 'C', DEFAULT_PRIME_PCT);
    const maturity = creditYearAndDay(
      creditAbsoluteDay(clock.yearIndex, clock.day) + termDays,
    );
    next = issueTermLoan(next, {
      id: `${CREDIT_LOAN_PREFIX}${product}-${item.id}`,
      balanceCents: amountCents,
      annualInterestBps,
      dueYearIndex: maturity.yearIndex,
      dueDay: maturity.day,
    });
    const disbursementApps = next.programsState?.applications ?? [];
    const pledgeId = pendingPledgeFor(disbursementApps, item.id);
    if (pledgeId !== null && !isCollateralPledged(disbursementApps, pledgeId)) {
      next = {
        ...next,
        programsState: {
          applications: recordCollateralPledge(
            disbursementApps.filter(
              (entry) =>
                entry !==
                `${COLLATERAL_PLEDGE_PENDING_PREFIX}${item.id}:${pledgeId}`,
            ),
            pledgeId,
          ),
          funds: next.programsState?.funds ?? {},
        },
      };
    }
    const cleanedFunds = { ...(next.programsState?.funds ?? {}) };
    for (const key of Object.keys(cleanedFunds)) {
      if (key.startsWith(`credit_${item.id}_`)) delete cleanedFunds[key];
    }
    next = {
      ...next,
      programsState: {
        applications: [...(next.programsState?.applications ?? [])],
        funds: cleanedFunds,
      },
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
      notices: [
        ...next.notices,
        {
          id: `NOTICE-CREDIT-DISBURSED-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CREDIT_DISBURSED',
          message:
            `Credit disbursed: ${product} ${amountCents}c at ` +
            `${annualInterestBps}bps due ${maturity.yearIndex}:${maturity.day}`,
        },
      ],
    };
  }
  return next;
}
