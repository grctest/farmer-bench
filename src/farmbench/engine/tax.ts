/** Calculates farm tax liabilities and payment amounts from accounting inputs. */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

export interface TaxInputs {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly estimatedPaymentsCents: number;
}

// @lat: [[finance#Finance and capital#Obligations, tax, and bankruptcy]]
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

/** Straight-line depreciation schedule: one entry per year of useful life. */
export function depreciationScheduleCents(
  costCents: number,
  usefulLifeYears: number,
): readonly number[] {
  if (!Number.isSafeInteger(costCents) || costCents < 0) {
    throw new RangeError('cost must be non-negative whole cents');
  }
  if (!Number.isSafeInteger(usefulLifeYears) || usefulLifeYears <= 0) {
    throw new RangeError('useful life must be a positive safe integer');
  }
  if (costCents === 0) {
    return Array.from({ length: usefulLifeYears }, () => 0);
  }
  const yearly = Math.floor(costCents / usefulLifeYears);
  const schedule = Array.from({ length: usefulLifeYears }, () => yearly);
  schedule[usefulLifeYears - 1] = costCents - yearly * (usefulLifeYears - 1);
  return schedule;
}

/** Structured income-tax form readout exchanged between tax callers. */
export interface TaxFormReadout {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly depreciationCents: number;
  readonly expensingCents: number;
  readonly taxableIncomeCents: number;
  readonly taxDueCents: number;
  readonly prepaidCents: number;
  readonly balanceDueCents: number;
  readonly refundCents: number;
}

/** Builds the income-tax form readout from stated figures and prepayments. */
export function taxFormReadout(input: {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly depreciationCents?: number;
  readonly expensingCents?: number;
  readonly prepaidCents?: number;
  readonly rateBps?: number;
}): TaxFormReadout {
  const depreciationCents = input.depreciationCents ?? 0;
  const expensingCents = input.expensingCents ?? 0;
  const prepaidCents = input.prepaidCents ?? 0;
  const rateBps = input.rateBps ?? 2000;
  for (const [name, value] of [
    ['income', input.incomeCents],
    ['deductions', input.deductionsCents],
    ['depreciation', depreciationCents],
    ['expensing', expensingCents],
    ['prepaid', prepaidCents],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${name} must be non-negative whole cents`);
    }
  }
  if (!Number.isFinite(rateBps) || rateBps < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  const taxableIncomeCents = Math.max(
    0,
    input.incomeCents -
      input.deductionsCents -
      depreciationCents -
      expensingCents,
  );
  const taxDueCents = Math.round((taxableIncomeCents * rateBps) / 10000);
  return {
    incomeCents: input.incomeCents,
    deductionsCents: input.deductionsCents,
    depreciationCents,
    expensingCents,
    taxableIncomeCents,
    taxDueCents,
    prepaidCents,
    balanceDueCents: Math.max(0, taxDueCents - prepaidCents),
    refundCents: Math.max(0, prepaidCents - taxDueCents),
  };
}

/** Ledger-income threshold that marks a farm as needing a year-end filing. */
export const TAX_FILING_THRESHOLD_CENTS = 500_000;

/** Prefix recording a year-end extension memo for a crop year. */
export const TAX_EXTENSION_PREFIX = 'tax_extension:';

/**
 * Day-365 year-end completion: a farm with ledger income but no filed return
 * gets an automatic extension memo (no assessment, no lock — filing the
 * return still settles the year). Quiet otherwise so no-op runs are untouched.
 */
export function postYearEndTaxExtension(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.day !== 365) return state;
  const applications = state.programsState?.applications ?? [];
  const filed = applications.some(
    (entry) =>
      entry.startsWith(TAX_FILED_PREFIX) &&
      entry.split(':')[1] === String(clock.yearIndex),
  );
  if (filed) return state;
  const extensionKey = `${TAX_EXTENSION_PREFIX}${clock.yearIndex}`;
  if (applications.includes(extensionKey)) return state;
  const measuredCents =
    accountBalanceCents(state.ledger, 'crop_sales') +
    accountBalanceCents(state.ledger, 'livestock_sales') +
    accountBalanceCents(state.ledger, 'other_income') +
    accountBalanceCents(state.ledger, 'gov_payments') +
    accountBalanceCents(state.ledger, 'custom_work');
  if (measuredCents < TAX_FILING_THRESHOLD_CENTS) return state;
  return {
    ...withApplications(state, [...applications, extensionKey]),
    notices: [
      ...state.notices,
      {
        id: `NOTICE-TAX-EXTENSION-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'TAX_EXTENSION_FILED',
        message: `Year-end extension memo recorded for ${clock.yearIndex}; file the return to settle`,
      },
    ],
  };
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
        yearIndex: clock.yearIndex,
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
