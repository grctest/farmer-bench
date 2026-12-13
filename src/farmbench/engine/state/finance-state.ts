/** Finance, loans, and obligation state.
 *
 * Purpose: owns FinanceState, TermLoanState, MandatoryPaymentFailureState, and ObligationState.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

// @lat: [[state-seams#State seams#Field and records]]
/** Structured finance state exchanged between types callers. */
export interface FinanceState {
  cashCents: number;
  debtCents: number;
  operatingLineCents: number;
  termLoans?: TermLoanState[];
  taxPrepaidCents?: number;
  taxLastFiled?: {
    readonly incomeCents: number;
    readonly yearIndex: number;
    readonly day: number;
  };
  taxAuditedYear?: number;
  negativeCashDays?: number;
  insolventDays?: number;
  defaultedLoanId?: string;
  mandatoryPaymentFailure?: MandatoryPaymentFailureState;
  propertyTaxAccrualYearIndex?: number;
  propertyTaxAccruedCents?: number;
  propertyTaxInstallmentsPaid?: number;
}

/** Structured term loan state exchanged between types callers. */
export interface TermLoanState {
  readonly id: string;
  readonly balanceCents: number;
  readonly annualInterestBps: number;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  /**
   * Outstanding principal; the rest of `balanceCents` is capitalized charge.
   * Absent on legacy loans that never recorded it.
   */
  readonly principalCents?: number;
  readonly microInterestChargedThroughDay?: number;
}

/** Structured mandatory payment failure state exchanged between types callers. */
export interface MandatoryPaymentFailureState {
  readonly kind: 'lease_rent' | 'property_tax';
  readonly yearIndex: number;
  readonly day: number;
  readonly amountCents: number;
  readonly shortfallCents: number;
}

/** Named obligation kind variant used across types. */
export type ObligationKind = 'lease_rent';

/** Structured obligation state exchanged between types callers. */
export interface ObligationState {
  id: string;
  kind: ObligationKind;
  dueDay: number;
  amountCents: number;
}
