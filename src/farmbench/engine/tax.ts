/** Calculates farm tax liabilities and payment amounts from accounting inputs. */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

export interface TaxInputs {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly estimatedPaymentsCents: number;
}

/** Calculates income subject to tax after allowed adjustments. */
export function taxableIncome(inputs: TaxInputs): number {
  return Math.max(0, inputs.incomeCents - inputs.deductionsCents);
}

/** Estimates the tax payment owed on current taxable income. */
export function estimatedTaxDue(inputs: TaxInputs, rateBps: number): number {
  return Math.round((taxableIncome(inputs) * rateBps) / 10000);
}

/** Calculates the penalty for paying less than the required estimated tax. */
export function underpaymentPenalty(
  dueCents: number,
  paidCents: number,
  penaltyRateBps: number,
): number {
  const shortfall = Math.max(0, dueCents - paidCents);
  return Math.round((shortfall * penaltyRateBps) / 10000);
}

/** Prepayments reduce the current-period tax owed (estimated-payment carryover). */
export function prepaidTaxCents(
  incomeCents: number,
  prepayCents: number,
): number {
  if (!Number.isFinite(incomeCents) || incomeCents < 0) {
    throw new RangeError('income must be finite and non-negative');
  }
  if (!Number.isFinite(prepayCents) || prepayCents < 0) {
    throw new RangeError('prepay must be finite and non-negative');
  }
  return Math.min(prepayCents, incomeCents);
}

/** Cash-basis taxable income: deductions plus the prepay both reduce it. */
export function cashBasisTaxableIncome(
  inputs: TaxInputs,
  prepayCents = 0,
): number {
  if (!Number.isFinite(prepayCents) || prepayCents < 0) {
    throw new RangeError('prepay must be finite and non-negative');
  }
  return Math.max(0, inputs.incomeCents - inputs.deductionsCents - prepayCents);
}

/** Straight-line depreciation over a published useful life. */
export function depreciationExpenseCents(
  costCents: number,
  usefulLifeYears: number,
): number {
  if (!Number.isFinite(costCents) || costCents < 0) {
    throw new RangeError('cost must be finite and non-negative');
  }
  if (!Number.isSafeInteger(usefulLifeYears) || usefulLifeYears <= 0) {
    throw new RangeError('useful life must be a positive safe integer');
  }
  return Math.round(costCents / usefulLifeYears);
}

/** Section-179-style expensing: the deduction never exceeds the eligible spend. */
export function expensingDeductionCents(
  eligibleSpendCents: number,
  expensingLimitCents: number,
): number {
  if (!Number.isFinite(eligibleSpendCents) || eligibleSpendCents < 0) {
    throw new RangeError('eligible spend must be finite and non-negative');
  }
  if (!Number.isFinite(expensingLimitCents) || expensingLimitCents < 0) {
    throw new RangeError('expensing limit must be finite and non-negative');
  }
  return Math.min(eligibleSpendCents, expensingLimitCents);
}

/**
 * Property tax liability for owned acres at a published per-acre rate.
 *
 * Canonical per-acre liability calculator: property-tax.ts:18 (applyPropertyTax)
 * accrues and settles the same liability against owned parcels at Night, but
 * this pure helper remains the canonical calculator for readouts and tests.
 */
export function propertyTaxLiabilityCents(
  ownedAcres: number,
  ratePerAcreCents: number,
): number {
  if (!Number.isFinite(ownedAcres) || ownedAcres < 0) {
    throw new RangeError('owned acres must be finite and non-negative');
  }
  if (!Number.isFinite(ratePerAcreCents) || ratePerAcreCents < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  return Math.round(ownedAcres * ratePerAcreCents);
}

/** Provisional underpayment-penalty rate (bps) applied at Night. */
export const TAX_UNDERPAYMENT_PENALTY_RATE_BPS = 500;

/** Prefix recording a filed tax return for the Night penalty path. */
export const TAX_FILED_PREFIX = 'tax_filed:';

/** Prefix marking a Night-posted underpayment penalty. */
export const TAX_PENALTY_PREFIX = 'tax_penalty:';

/** Replaces the applications list while preserving the funds seam. */
function withApplications(
  state: FarmState,
  applications: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Posts the Night underpayment penalty for a filed return with a shortfall. */
export function postUnderpaymentPenalty(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const filed = [...applications]
    .reverse()
    .find(
      (entry) =>
        entry.startsWith(TAX_FILED_PREFIX) &&
        entry.split(':')[1] === String(clock.yearIndex),
    );
  if (filed === undefined) return state;
  const penaltyKey = `${TAX_PENALTY_PREFIX}${clock.yearIndex}`;
  if (applications.includes(penaltyKey)) return state;
  const parts = filed.split(':');
  const incomeCents = Number(parts[2]);
  const deductionsCents = Number(parts[3]);
  const prepaidAppliedCents = Number(parts[4]);
  if (
    !Number.isSafeInteger(incomeCents) ||
    !Number.isSafeInteger(deductionsCents) ||
    !Number.isSafeInteger(prepaidAppliedCents)
  ) {
    return state;
  }
  const due = estimatedTaxDue(
    {
      incomeCents,
      deductionsCents,
      estimatedPaymentsCents: 0,
    },
    2000,
  );
  if (due - prepaidAppliedCents <= 0) return state;
  const penalty = underpaymentPenalty(
    due,
    prepaidAppliedCents,
    TAX_UNDERPAYMENT_PENALTY_RATE_BPS,
  );
  if (penalty <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Underpayment penalty (${clock.yearIndex})`,
    [
      {
        accountId: 'taxes',
        direction: 'debit',
        amountCents: penalty,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: penalty,
      },
    ],
  );
  const next: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-UNDERPAYMENT-${clock.yearIndex}`,
        day: clock.day,
        phase: clock.phase,
        code: 'UNDERPAYMENT_PENALTY',
        message: `Estimated-tax shortfall ${due - prepaidAppliedCents}c; penalty ${penalty}c`,
      },
    ],
  };
  return withApplications(next, [...applications, penaltyKey]);
}

/** Moves eligible income into a later tax period under the selected deferral rule. */
export function deferIncome(
  amountCents: number,
  fromYear: number,
  toYear: number,
): { amountCents: number; fromYear: number; toYear: number } {
  return { amountCents, fromYear, toYear };
}
