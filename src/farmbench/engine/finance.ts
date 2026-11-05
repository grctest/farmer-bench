import { applyEffects } from './effects.ts';
import type { FarmState } from './state/types.ts';

/** Borrows against the operating line and posts the cash/debt entries. */
export function borrowOperatingLine(
  state: FarmState,
  amountCents: number,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  if (amountCents <= 0) {
    throw new RangeError('borrow amount must be positive');
  }
  if (
    state.finance.debtCents + amountCents >
    state.finance.operatingLineCents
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
