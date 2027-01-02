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
  /**
   * Consecutive nights with cash below zero (any overdraft), the clock the
   * overdraft distress fee reads. `negativeCashDays` counts the deeper
   * -200,000c threshold used by the `persistent_negative_cash` bankruptcy gate.
   */
  overdraftDays?: number;
  insolventDays?: number;
  defaultedLoanId?: string;
  mandatoryPaymentFailure?: MandatoryPaymentFailureState;
  propertyTaxAccrualYearIndex?: number;
  propertyTaxAccruedCents?: number;
  propertyTaxInstallmentsPaid?: number;
  /** Persisted once-only terminal insolvency settlement marker. */
  insolvencySettlement?: InsolvencySettlementRecord;
}

/** Persisted outcome of the one terminal insolvency settlement. */
export interface InsolvencySettlementRecord {
  readonly reason: string;
  readonly terminalDay: number;
  readonly liquidationDay: number;
  readonly payoutCents: number;
  readonly recoveredCents: number;
  readonly dischargedCents: number;
  readonly remainingDebtCents: number;
  readonly liquidationOrder: readonly string[];
  readonly onceKey: string;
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
  /** Level payment for amortising term loans, cents. Absent on bullet loans. */
  readonly installmentCents?: number;
  readonly nextInstallmentYearIndex?: number;
  readonly nextInstallmentDay?: number;
  /** Instalments still outstanding, including the next one due. */
  readonly remainingInstallments?: number;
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
  /** Crop year the due day belongs to; absent means the current crop year. */
  dueYearIndex?: number;
  amountCents: number;
}
