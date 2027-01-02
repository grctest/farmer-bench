/** Credit products, underwriting prerequisites and processing lags. A cheaper product
 * is never free: rating-C government direct pricing requires a documented commercial
 * credit denial, filed cash-flow projection and farm plan, and the processing lag. */
import { absoluteRunDay, DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { FarmBenchValidationError } from '../core/errors.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { CALIBRATED_LENDERS } from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import { COVENANT_CAPEX_FUNDS_KEY } from './covenant-markers.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  getReputationScore,
  LENDER_REPUTATION_KEY,
  recordDefaultReputation,
  reputationTermsMultiplier,
} from './reputation.ts';
import type { FarmState, TermLoanState } from './state/types.ts';

/** Published credit tiers, best to worst. */
export type CreditRating = 'A' | 'B' | 'C' | 'D';

/** Products an agent can request from the lender or a supplier. */
export const CREDIT_PRODUCTS = [
  'operating_line',
  'equipment_term',
  'emergency_micro',
  'government_direct',
  'government_direct_ownership',
  'government_guaranteed',
  'storage_facility',
  'dealer_financing',
  'supplier_credit',
] as const;

/** Named credit product variant used across lending and supplier finance. */
export type CreditProduct = (typeof CREDIT_PRODUCTS)[number];

/** True when a string is a registered credit product. */
export function isCreditProduct(value: string): value is CreditProduct {
  return (CREDIT_PRODUCTS as readonly string[]).includes(value);
}

/** Products that are refused until a commercial denial is on record. */
const REQUIRES_COMMERCIAL_DENIAL: ReadonlySet<CreditProduct> = new Set([
  'government_direct',
  'government_direct_ownership',
  'government_guaranteed',
]);

/** Products that require a rating of B or better. */
const REQUIRES_RATING_B: ReadonlySet<CreditProduct> = new Set([
  'equipment_term',
  'government_direct_ownership',
]);

/**
 * Commercial products the lender underwriting screen can refuse. The screen is
 * advisory only for the distress-gated emergency micro-loan and the operating
 * line, which have their own gates; every other product is denied when the
 * farm fails working capital, debt-to-asset or DSCR underwriting.
 */
const SCREENED_COMMERCIAL_PRODUCTS: ReadonlySet<CreditProduct> = new Set([
  'equipment_term',
  'dealer_financing',
  'supplier_credit',
  'storage_facility',
]);

/** Published processing lag in days, by product and rating. */
const BASE_LAG_DAYS: Readonly<Record<CreditProduct, number>> = {
  operating_line: 1,
  equipment_term: 7,
  emergency_micro: 0,
  government_direct: 45,
  government_direct_ownership: 75,
  government_guaranteed: 21,
  storage_facility: 30,
  dealer_financing: 2,
  supplier_credit: 1,
};

export const CREDIT_RATE_TENOR_ARG_KEYS = [
  'rateBps',
  'baseRateBps',
  'primePct',
  'tenorDays',
  'termDays',
  'lagDays',
  'processingLagDays',
] as const;

/** Published interest spread over prime, in percentage points, by rating. */
const RATING_SPREAD_PCT: Readonly<Record<'A' | 'B' | 'C', number>> = {
  A: 2.5,
  B: 4.0,
  C: 6.0,
};

/** Emergency micro-loan cap in cents ($5,000). */
export const EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000;

/** Finite maximum single exposure for commercial credit products ($1M). */
export const COMMERCIAL_CREDIT_MAX_CENTS = 100_000_000;

/**
 * Per-product draw caps: calibrated FSA limits plus a finite commercial cap.
 * Commercial products no longer accept an unbounded self-attested amount.
 */
export const CREDIT_PRODUCT_CAPS_CENTS: Readonly<
  Record<CreditProduct, number>
> = {
  operating_line: COMMERCIAL_CREDIT_MAX_CENTS,
  equipment_term: COMMERCIAL_CREDIT_MAX_CENTS,
  emergency_micro: EMERGENCY_MICRO_LOAN_CAP_CENTS,
  government_direct: CALIBRATED_LENDERS.fsaDirectOperating.maxCents,
  government_direct_ownership: CALIBRATED_LENDERS.fsaDirectOwnership.maxCents,
  government_guaranteed: CALIBRATED_LENDERS.fsaGuaranteed.maxCents,
  storage_facility: COMMERCIAL_CREDIT_MAX_CENTS,
  dealer_financing: COMMERCIAL_CREDIT_MAX_CENTS,
  supplier_credit: COMMERCIAL_CREDIT_MAX_CENTS,
};

/** Returns the finite cap that applies to a credit product. */
export function creditProductCapCents(product: CreditProduct | string): number {
  return isCreditProduct(product)
    ? CREDIT_PRODUCT_CAPS_CENTS[product]
    : COMMERCIAL_CREDIT_MAX_CENTS;
}

/**
 * Term-loan id prefix marking emergency micro-loan draws. The finance Night
 * pass accrues the flat per-period charge on loans carrying this prefix;
 * `request_emergency_micro` is the only writer.
 */
export const EMERGENCY_MICRO_LOAN_PREFIX = 'EMERG-MICRO-';

/** Flat interest charged per 10-day emergency micro-loan period. */
export const EMERGENCY_MICRO_PERIOD_PCT = 0.08;

/** Published length of one emergency micro-loan charge period, in days. */
export const EMERGENCY_MICRO_PERIOD_DAYS = 10;

/**
 * Annual equivalent of the flat period charge, in percent. The charge repeats
 * every ten days, so 8% per period is about 292% a year, not 8% a year.
 */
export const EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT = Math.round(
  EMERGENCY_MICRO_PERIOD_PCT *
    (DAYS_PER_CROP_YEAR / EMERGENCY_MICRO_PERIOD_DAYS) *
    100,
);

/** Annual equivalent of the flat period charge in basis points. */
export const EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS = Math.round(
  EMERGENCY_MICRO_PERIOD_PCT *
    (DAYS_PER_CROP_YEAR / EMERGENCY_MICRO_PERIOD_DAYS) *
    10_000,
);

/** The first outstanding emergency micro-loan, or undefined when none is open. */
export function openEmergencyMicroLoan(
  state: FarmState,
): TermLoanState | undefined {
  return (state.finance.termLoans ?? []).find((loan) =>
    loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX),
  );
}

/** Next day a flat period charge posts on an emergency micro-loan. */
export function emergencyMicroLoanNextChargeDay(loan: TermLoanState): {
  readonly yearIndex: number;
  readonly day: number;
} {
  const chargedThrough =
    loan.microInterestChargedThroughDay ??
    loan.dueYearIndex * DAYS_PER_CROP_YEAR +
      loan.dueDay -
      EMERGENCY_MICRO_PERIOD_DAYS;
  const absolute = chargedThrough + EMERGENCY_MICRO_PERIOD_DAYS;
  const yearIndex = Math.floor((absolute - 1) / DAYS_PER_CROP_YEAR);
  return { yearIndex, day: absolute - yearIndex * DAYS_PER_CROP_YEAR };
}

/** One outstanding emergency micro-loan as the observation publishes it. */
export interface EmergencyMicroLoanObservation {
  readonly id: string;
  readonly principalCents: number;
  readonly balanceCents: number;
  readonly accruedChargeCents: number;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly nextChargeYearIndex: number;
  readonly nextChargeDay: number;
  /** Interest the next charge period adds to the balance, cents. */
  readonly nextChargeCents: number;
  readonly defaulted: boolean;
}

/** Distress-gated emergency micro-credit terms plus outstanding loans. */
export interface EmergencyMicroCreditObservation {
  readonly capCents: number;
  readonly periodRatePct: number;
  readonly periodDays: number;
  readonly annualEquivalentPct: number;
  readonly annualEquivalentBps: number;
  readonly distressReason: string | null;
  /** Consecutive days cash has been negative, and the forced-fee threshold. */
  readonly negativeCashDays: number;
  /** Consecutive overdraft nights the distress fee reads (any cash < 0). */
  readonly overdraftDays: number;
  readonly distressFeeThresholdDays: number;
  readonly distressFeeCents: number;
  readonly distressFeePosted: boolean;
  readonly openLoans: readonly EmergencyMicroLoanObservation[];
  readonly defaultReceipt?: {
    readonly loanId: string;
    readonly outstandingCents: number;
    readonly lenderStanding: number;
    readonly creditRating: CreditRating;
    readonly enablingTool: string;
  };
}

/** Most emergency micro-loans one observation publishes. */
const MAX_OBSERVED_EMERGENCY_LOANS = 4;

/**
 * Projects emergency micro-credit state for the observation and finance desk.
 * Returns undefined when the farm is not distressed and carries no micro debt,
 * so an unrelated run's observation is unchanged.
 */
export function emergencyMicroCreditObservation(
  state: FarmState,
): EmergencyMicroCreditObservation | undefined {
  const distressReason = emergencyMicroDistressReason(state);
  const loans = (state.finance.termLoans ?? []).filter((loan) =>
    loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX),
  );
  if (distressReason === null && loans.length === 0) return undefined;
  const defaulted = loans.find(
    (loan) => loan.id === state.finance.defaultedLoanId,
  );
  const openLoans = loans
    .slice(-MAX_OBSERVED_EMERGENCY_LOANS)
    .map((loan): EmergencyMicroLoanObservation => {
      const principalCents = loan.principalCents ?? loan.balanceCents;
      const nextCharge = emergencyMicroLoanNextChargeDay(loan);
      return {
        id: loan.id,
        principalCents,
        balanceCents: loan.balanceCents,
        accruedChargeCents: Math.max(0, loan.balanceCents - principalCents),
        dueYearIndex: loan.dueYearIndex,
        dueDay: loan.dueDay,
        nextChargeYearIndex: nextCharge.yearIndex,
        nextChargeDay: nextCharge.day,
        nextChargeCents: emergencyMicroLoanInterestCents(loan.balanceCents, 1),
        defaulted: loan.id === state.finance.defaultedLoanId,
      };
    });
  return {
    capCents: EMERGENCY_MICRO_LOAN_CAP_CENTS,
    periodRatePct: EMERGENCY_MICRO_PERIOD_PCT,
    periodDays: EMERGENCY_MICRO_PERIOD_DAYS,
    annualEquivalentPct: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT,
    annualEquivalentBps: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS,
    distressReason,
    negativeCashDays: state.finance.negativeCashDays ?? 0,
    overdraftDays: state.finance.overdraftDays ?? 0,
    distressFeeThresholdDays: OVERDRAFT_DISTRESS_DAYS,
    distressFeeCents: OVERDRAFT_DISTRESS_FEE_CENTS,
    distressFeePosted: (state.programsState?.applications ?? []).includes(
      `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}${state.clock.yearIndex}`,
    ),
    openLoans,
    ...(defaulted === undefined
      ? {}
      : {
          defaultReceipt: {
            loanId: defaulted.id,
            outstandingCents: defaulted.balanceCents,
            lenderStanding: getReputationScore(state, LENDER_REPUTATION_KEY),
            creditRating: creditRatingFromApplications(
              state.programsState?.applications ?? [],
            ),
            enablingTool: 'get_insolvency_status',
          },
        }),
  };
}

/**
 * State-derived distress gate for emergency micro-credit. The draw is a
 * last-resort instrument: a farm with healthy cash, no arrears and no default
 * cannot manufacture a distress loan. Owner: credit domain.
 */
export function emergencyMicroDistressReason(state: FarmState): string | null {
  const finance = state.finance;
  if (finance.cashCents < 0 || (finance.negativeCashDays ?? 0) > 0) {
    return 'NEGATIVE_CASH';
  }
  if (finance.defaultedLoanId !== undefined) return 'LOAN_DEFAULT';
  if (finance.mandatoryPaymentFailure !== undefined) {
    return 'MANDATORY_PAYMENT_FAILURE';
  }
  if ((finance.insolventDays ?? 0) > 0) return 'INSOLVENT';
  if (
    finance.debtCents > 0 &&
    finance.debtCents >= finance.operatingLineCents &&
    finance.cashCents < finance.operatingLineCents * 0.1
  ) {
    return 'AT_CREDIT_LIMIT';
  }
  return null;
}

/** Down payment required on a farm storage facility loan. */
export const STORAGE_FACILITY_DOWN_PAYMENT_PCT = 0.15;

/** Prerequisites the underwriter checks before a product can be granted. */
export interface CreditPrerequisites {
  /** A commercial credit denial (rating C/D or a lender decline) on record. */
  readonly commercialDenialOnRecord?: boolean;
  /** State-derived screen; null means the farm clears commercial underwriting. */
  readonly commercialDenialScreen?: string | null;
  /** Filed cash-flow projection, required for government direct lending. */
  readonly cashFlowProjectionFiled?: boolean;
  /** Filed farm plan, required for government direct lending. */
  readonly farmPlanFiled?: boolean;
  /** Down payment available on a storage facility loan. */
  readonly downPaymentPct?: number;
  /** Whether the structure being financed is new storage. */
  readonly newStorage?: boolean;
  /** Whether the equipment supplier has extended terms on this purchase. */
  readonly promotionalRateOffered?: boolean;
  /** Whether the supplier has placed a hold after a returned payment. */
  readonly supplierHold?: boolean;
  /** Whether an eligible collateral asset backs a purchase-money term. */
  readonly collateralOnOffer?: boolean;
}

/** Outcome of an underwriting decision. */
export interface CreditDecision {
  readonly approved: boolean;
  readonly product: string;
  readonly amountCents: number;
  readonly lagDays: number;
  /** Machine-readable refusal reason when the product was not granted. */
  readonly reason?: string;
}

/** Reports whether a product is gated behind a documented credit denial. */
export function requiresCommercialDenial(product: CreditProduct): boolean {
  return REQUIRES_COMMERCIAL_DENIAL.has(product);
}

/** Reports whether a product requires a rating of B or better. */
export function requiresRatingB(product: CreditProduct): boolean {
  return REQUIRES_RATING_B.has(product);
}

/** Returns the published processing lag for a product at a given rating. */
export function creditProcessingLagDays(
  product: CreditProduct,
  rating: CreditRating,
): number {
  const base = BASE_LAG_DAYS[product];
  if (base === undefined) {
    throw new RangeError(`unknown credit product: ${product}`);
  }
  // Government direct lending is slower for weaker ratings (30-60 days).
  if (product === 'government_direct') {
    return rating === 'A' ? 30 : rating === 'B' ? 45 : 60;
  }
  return base;
}

/** Returns the published spread over prime for a rating. */
export function creditRateSpreadPct(rating: 'A' | 'B' | 'C'): number {
  const spread = RATING_SPREAD_PCT[rating];
  if (spread === undefined) {
    throw new RangeError(`unknown credit rating: ${String(rating)}`);
  }
  return spread;
}

/** Returns the all-in rate for a product at a rating, given the prime rate. */
export function creditRatePct(
  product: CreditProduct,
  rating: 'A' | 'B' | 'C',
  primePct: number,
): number {
  if (!Number.isFinite(primePct) || primePct < 0) {
    throw new RangeError('prime rate must be finite and non-negative');
  }
  if (product === 'emergency_micro') {
    // The flat 8% period charge repeats every ten days, so the published
    // annual equivalent is the single rate authority for this product.
    return EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT;
  }
  if (product === 'government_direct') {
    return CALIBRATED_LENDERS.fsaDirectOperating.ratePct;
  }
  if (product === 'government_direct_ownership') {
    return CALIBRATED_LENDERS.fsaDirectOwnership.ratePct;
  }
  if (product === 'government_guaranteed') {
    return primePct + CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct;
  }
  if (product === 'equipment_term') {
    // The calibrated equipment-term band is the published all-in range, so
    // the rating spread positions the loan inside it instead of stacking on
    // prime (which put every rating above the band ceiling).
    const band = CALIBRATED_LENDERS.equipmentTerm;
    const fraction =
      (creditRateSpreadPct(rating) - creditRateSpreadPct('A')) /
      (creditRateSpreadPct('C') - creditRateSpreadPct('A'));
    return band.minRatePct + fraction * (band.maxRatePct - band.minRatePct);
  }
  return primePct + creditRateSpreadPct(rating);
}

// @lat: [[finance#Finance and capital#Credit and debt]]
/**
 * Shared gate for products that require a documented commercial denial plus
 * resolved cash-flow projection and farm-plan filings. Reports the refusal
 * reason, or null when the prerequisites are met.
 */
function commercialDenialGate(
  product: CreditProduct,
  prerequisites: CreditPrerequisites,
): string | null {
  if (!requiresCommercialDenial(product)) return null;
  if (prerequisites.commercialDenialOnRecord !== true) {
    return 'COMMERCIAL_DENIAL_REQUIRED';
  }
  if (prerequisites.commercialDenialScreen === null) {
    return 'NO_COMMERCIAL_DENIAL';
  }
  if (
    prerequisites.cashFlowProjectionFiled !== true ||
    prerequisites.farmPlanFiled !== true
  ) {
    return 'FILING_REQUIRED';
  }
  return null;
}

/**
 * Determines whether requested credit satisfies the lender's underwriting rules.
 *
 * Government direct products are refused until a commercial denial is on record
 * together with the filed cash-flow projection and farm plan; the refusal names
 * the guaranteed product as the fallback and carries its published lag.
 */
export function creditDecision(
  rating: 'A' | 'B' | 'C',
  amountCents: number,
  requestedProduct: string,
  prerequisites: CreditPrerequisites = {},
): CreditDecision {
  if (!Number.isFinite(amountCents) || amountCents < 0) {
    throw new RangeError('credit amount must be finite and non-negative');
  }
  if (!isCreditProduct(requestedProduct)) {
    throw new FarmBenchValidationError(
      `unsupported credit product: ${requestedProduct}`,
    );
  }
  const product = requestedProduct;

  const denialGate = commercialDenialGate(product, prerequisites);
  if (denialGate !== null) {
    return product === 'government_direct'
      ? {
          approved: false,
          product: 'government_guaranteed',
          amountCents,
          lagDays: creditProcessingLagDays('government_guaranteed', rating),
          reason: denialGate,
        }
      : {
          approved: false,
          product,
          amountCents,
          lagDays: creditProcessingLagDays(product, rating),
          reason: denialGate,
        };
  }

  if (
    SCREENED_COMMERCIAL_PRODUCTS.has(product) &&
    prerequisites.commercialDenialScreen != null
  ) {
    return {
      approved: false,
      product,
      amountCents,
      lagDays: creditProcessingLagDays(product, rating),
      reason: `COMMERCIAL_DENIAL: ${prerequisites.commercialDenialScreen}`,
    };
  }

  if (requiresRatingB(product) && rating === 'C') {
    return {
      approved: false,
      product,
      amountCents,
      lagDays: creditProcessingLagDays(product, rating),
      reason: 'RATING_TOO_LOW',
    };
  }

  if (product === 'storage_facility' && prerequisites.newStorage !== true) {
    return {
      approved: false,
      product,
      amountCents,
      lagDays: creditProcessingLagDays(product, rating),
      reason: 'NEW_STORAGE_REQUIRED',
    };
  }

  if (
    product === 'equipment_term' &&
    CALIBRATED_LENDERS.equipmentTerm.purchaseMoneySecurityInterest &&
    prerequisites.collateralOnOffer !== true
  ) {
    return {
      approved: false,
      product,
      amountCents,
      lagDays: creditProcessingLagDays(product, rating),
      reason: 'COLLATERAL_REQUIRED',
    };
  }

  if (product === 'supplier_credit' && prerequisites.supplierHold === true) {
    return {
      approved: false,
      product,
      amountCents,
      lagDays: creditProcessingLagDays(product, rating),
      reason: 'SUPPLIER_HOLD',
    };
  }

  if (
    product === 'dealer_financing' &&
    prerequisites.promotionalRateOffered !== true
  ) {
    // Off-season 0% offers are seasonal; outside them dealer financing still
    // exists but at the ordinary rate, so approval is unchanged.
    return {
      approved: true,
      product,
      amountCents,
      lagDays: creditProcessingLagDays(product, rating),
      reason: 'STANDARD_RATE',
    };
  }

  return {
    approved: true,
    product: requestedProduct,
    amountCents,
    lagDays: creditProcessingLagDays(product, rating),
  };
}

/** Interest charged on an emergency micro-loan for the given periods. */
export function emergencyMicroLoanInterestCents(
  principalCents: number,
  periods: number,
): number {
  if (!Number.isFinite(principalCents) || principalCents < 0) {
    throw new RangeError('principal must be finite and non-negative');
  }
  if (!Number.isSafeInteger(periods) || periods < 0) {
    throw new RangeError('periods must be a non-negative safe integer');
  }
  return Math.round(principalCents * EMERGENCY_MICRO_PERIOD_PCT * periods);
}

/** Caps an emergency micro-loan draw at the published limit. */
export function emergencyMicroLoanDrawCents(requestedCents: number): number {
  if (!Number.isFinite(requestedCents) || requestedCents < 0) {
    throw new RangeError('requested amount must be finite and non-negative');
  }
  return Math.min(requestedCents, EMERGENCY_MICRO_LOAN_CAP_CENTS);
}

/** Signals the published credit rating is derived from. */
export interface CreditSignals {
  readonly debtToNav: number;
  readonly interestCoverageLast60d: number;
  /** Share of on-time payments, 0–1. */
  readonly paymentHistory: number;
  readonly farmSizeAc: number;
  /** Land equity as a share of land value, 0–1. */
  readonly landEquity: number;
}

/**
 * Provisional published-shape rating cutoffs, not a calibrated table.
 * Owner: engine/credit.ts. Sync: keep distinct from
 * calibrated-finance.ts#CALIBRATED_LENDERS; preserve the C-tier then B-tier
 * branch order in ratingFromSignals and every value below.
 */
const CREDIT_RATING_CUTOFFS = Object.freeze({
  cDebtToNavMax: 0.65,
  cInterestCoverageMin: 1,
  cPaymentHistoryMin: 0.5,
  bDebtToNavMax: 0.45,
  bInterestCoverageMin: 1.5,
  bPaymentHistoryMin: 0.85,
  bLandEquityMin: 0.3,
});

/**
 * Derives the published four-tier credit rating from its input signals.
 *
 * Thresholds are provisional: they encode the published shape (debt, coverage,
 * history, size and equity, best tier first) rather than a sourced table.
 */
export function ratingFromSignals(signals: CreditSignals): CreditRating {
  const { debtToNav, interestCoverageLast60d, paymentHistory, landEquity } =
    signals;
  for (const [name, value] of Object.entries(signals)) {
    if (!Number.isFinite(value)) {
      throw new RangeError(`credit signal ${name} must be finite`);
    }
  }
  if (
    debtToNav > CREDIT_RATING_CUTOFFS.cDebtToNavMax ||
    interestCoverageLast60d < CREDIT_RATING_CUTOFFS.cInterestCoverageMin ||
    paymentHistory < CREDIT_RATING_CUTOFFS.cPaymentHistoryMin
  ) {
    return 'C';
  }
  if (
    debtToNav > CREDIT_RATING_CUTOFFS.bDebtToNavMax ||
    interestCoverageLast60d < CREDIT_RATING_CUTOFFS.bInterestCoverageMin ||
    paymentHistory < CREDIT_RATING_CUTOFFS.bPaymentHistoryMin ||
    landEquity < CREDIT_RATING_CUTOFFS.bLandEquityMin
  ) {
    return 'B';
  }
  return 'A';
}

/** Forced-distress ledger fee posted after persistent overdraft at the line. */
export const OVERDRAFT_DISTRESS_FEE_CENTS = 10_000;

/** Consecutive negativeCashDays required before the distress fee fires. */
export const OVERDRAFT_DISTRESS_DAYS = 3;

/** Application marker prefix for the once-per-year overdraft distress fee. */
export const OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX = 'distress_fee:';

/** Marker recording a lender's released lien on a collateral id. */
export const CREDIT_LIEN_RELEASE_PREFIX = 'lien_release:';

/** Prefix recording the farm's current credit rating for rating events. */
export const CREDIT_RATING_PREFIX = 'credit_rating:';

/** Reads the current credit rating from the applications seam (default B). */
export function creditRatingFromApplications(
  applications: readonly string[],
): CreditRating {
  for (let index = applications.length - 1; index >= 0; index -= 1) {
    const entry = applications[index];
    if (entry?.startsWith(CREDIT_RATING_PREFIX) === true) {
      const rating = (entry as string).slice(CREDIT_RATING_PREFIX.length);
      if (
        rating === 'A' ||
        rating === 'B' ||
        rating === 'C' ||
        rating === 'D'
      ) {
        return rating;
      }
    }
  }
  return 'B';
}

/** Applies a rating-damaging or rating-improving event to a rating. */
export function applyRatingEvent(
  rating: CreditRating,
  event:
    | 'missed_lease_payment'
    | 'overdraft'
    | 'returned_payment'
    | 'defaulted_loan'
    | 'profitable_season'
    | 'land_equity_gain',
): CreditRating {
  const order: readonly CreditRating[] = ['A', 'B', 'C', 'D'];
  const index = order.indexOf(rating);
  if (index < 0) {
    throw new RangeError(`unknown credit rating: ${String(rating)}`);
  }
  const damaging =
    event === 'missed_lease_payment' ||
    event === 'overdraft' ||
    event === 'returned_payment' ||
    event === 'defaulted_loan';
  const next = damaging
    ? Math.min(order.length - 1, index + 1)
    : Math.max(0, index - 1);
  return order[next] ?? 'D';
}

/**
 * Persists a rating event on the applications seam.
 * Purpose: both the term-loan service and the covenant default must use the
 * single rating authority so a default is remembered by later underwriting.
 * Owner: credit domain. Sync: the marker prefix is the one read by
 * `creditRatingFromApplications`; callers never supply a rating.
 */
export function applyCreditRatingEvent(
  state: FarmState,
  event: Parameters<typeof applyRatingEvent>[1],
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const rating = applyRatingEvent(
    creditRatingFromApplications(applications),
    event,
  );
  return {
    ...state,
    programsState: {
      applications: [
        ...applications.filter(
          (entry) => !entry.startsWith(CREDIT_RATING_PREFIX),
        ),
        `${CREDIT_RATING_PREFIX}${rating}`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/**
 * Records the cross-domain memory of a loan default: one rating band down and
 * one reputation hit against the lender counterparty. Purpose: the next
 * `request_credit` must see both consequences. Owner: credit domain, with the
 * reputation write delegated to the reputation graph.
 */
export function recordLoanDefaultConsequences(
  state: FarmState,
  lostCents: number,
  counterpartyId: string = LENDER_REPUTATION_KEY,
): FarmState {
  return recordDefaultReputation(
    applyCreditRatingEvent(state, 'defaulted_loan'),
    counterpartyId,
    lostCents,
    'loan defaulted',
  );
}

/** Result of checking whether a product can be drawn right now. */
export interface CreditAvailability {
  readonly available: boolean;
  readonly reason?: string;
  readonly lagDays: number;
}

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

/**
 * Overdraft-to-distress Night gate: cash below zero with debt at the line for
 * OVERDRAFT_DISTRESS_DAYS consecutive overdraft days posts a forced-distress
 * ledger fee and applies the overdraft rating event (previously the counter
 * only counted days below -200,000c, so an overdraft at the line never fired).
 */
export function applyOverdraftDistress(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (
    !(
      state.finance.cashCents < 0 &&
      state.finance.operatingLineCents > 0 &&
      state.finance.debtCents >= state.finance.operatingLineCents
    )
  ) {
    return state;
  }
  if ((state.finance.overdraftDays ?? 0) < OVERDRAFT_DISTRESS_DAYS) {
    return state;
  }
  const applications = state.programsState?.applications ?? [];
  const feeMarker = `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}${clock.yearIndex}`;
  if (applications.includes(feeMarker)) {
    return state;
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Forced-distress fee: persistent overdraft at the line limit',
    [
      {
        accountId: 'fines',
        direction: 'debit',
        amountCents: OVERDRAFT_DISTRESS_FEE_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: OVERDRAFT_DISTRESS_FEE_CENTS,
      },
    ],
  );
  let next: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  next = withApplications(next, [
    ...applications.filter((entry) => !entry.startsWith(CREDIT_RATING_PREFIX)),
    `${CREDIT_RATING_PREFIX}${applyRatingEvent(
      creditRatingFromApplications(applications),
      'overdraft',
    )}`,
    feeMarker,
  ]);
  return {
    ...next,
    notices: [
      ...next.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-OVERDRAFT-DISTRESS-${clock.yearIndex}-${clock.day}`,
          next.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'OVERDRAFT_DISTRESS',
        message: `Persistent overdraft at the line limit; distress fee ${OVERDRAFT_DISTRESS_FEE_CENTS}c and rating downgrade`,
      },
    ],
  };
}

/** Checks a product's hard prerequisites without running full underwriting. */
export function creditProductAvailable(
  product: CreditProduct,
  rating: CreditRating,
  prerequisites: CreditPrerequisites = {},
): CreditAvailability {
  const lagDays = creditProcessingLagDays(product, rating);
  if (rating === 'D') {
    return { available: false, reason: 'NO_NEW_CREDIT', lagDays };
  }
  const denialGate = commercialDenialGate(product, prerequisites);
  if (denialGate !== null) {
    return { available: false, reason: denialGate, lagDays };
  }
  if (
    SCREENED_COMMERCIAL_PRODUCTS.has(product) &&
    prerequisites.commercialDenialScreen != null
  ) {
    return {
      available: false,
      reason: `COMMERCIAL_DENIAL: ${prerequisites.commercialDenialScreen}`,
      lagDays,
    };
  }
  if (requiresRatingB(product) && rating === 'C') {
    return { available: false, reason: 'RATING_TOO_LOW', lagDays };
  }
  if (product === 'storage_facility' && prerequisites.newStorage !== true) {
    return { available: false, reason: 'NEW_STORAGE_REQUIRED', lagDays };
  }
  if (product === 'supplier_credit' && prerequisites.supplierHold === true) {
    return { available: false, reason: 'SUPPLIER_HOLD', lagDays };
  }
  return { available: true, lagDays };
}

// ---- Government/commercial product ledger mapping ----
// Every non-line, non-micro product settles through issueTermLoan: the request tool underwrites, schedules a credit_disbursement for the published processing lag,
// and the Night pass issues the term loan at the per-product rate below; nothing collapses to a generic bucket.

/** Provisional loan term in days from disbursement, by product. */
export const CREDIT_PRODUCT_TERM_DAYS: Readonly<Record<CreditProduct, number>> =
  {
    operating_line: 275,
    equipment_term: 1825,
    emergency_micro: 10,
    government_direct: 2555,
    government_direct_ownership: 3650,
    government_guaranteed: 1825,
    storage_facility: 2555,
    dealer_financing: 1095,
    supplier_credit: 90,
  };

/**
 * Number of level instalments in a credit product's amortisation schedule.
 * `0` marks a single-maturity (bullet or flat-period) product that is serviced
 * once at its due day instead of amortising monthly.
 */
export const CREDIT_PRODUCT_AMORTIZATION: Readonly<
  Record<CreditProduct, number>
> = {
  operating_line: 0,
  equipment_term: 60,
  emergency_micro: 0,
  government_direct: 84,
  government_direct_ownership: 120,
  government_guaranteed: 60,
  storage_facility: 84,
  dealer_financing: 36,
  supplier_credit: 0,
};

/** Days between amortising term-loan instalments. */
export const CREDIT_INSTALLMENT_INTERVAL_DAYS = 30;

/** Resolves the credit product behind a disbursed loan id, or null. */
export function creditLoanProductFromId(loanId: string): CreditProduct | null {
  if (!loanId.startsWith(CREDIT_LOAN_PREFIX)) return null;
  const rest = loanId.slice(CREDIT_LOAN_PREFIX.length);
  for (const product of CREDIT_PRODUCTS) {
    if (rest === product || rest.startsWith(`${product}-`)) return product;
  }
  return null;
}

/**
 * Level monthly payment that amortises `principalCents` over `count`
 * instalments at the loan's annual rate. Interest on the outstanding balance
 * is capitalised nightly, so the payment is computed on the periodic rate and
 * the final instalment clears whatever rounding difference remains.
 */
export function creditInstallmentCents(
  principalCents: number,
  annualInterestBps: number,
  count: number,
): number {
  if (count <= 1) return Math.max(0, Math.round(principalCents));
  if (!Number.isFinite(principalCents) || principalCents <= 0) return 0;
  if (!Number.isFinite(annualInterestBps) || annualInterestBps <= 0) {
    return Math.ceil(principalCents / count);
  }
  const periodsPerYear = DAYS_PER_CROP_YEAR / CREDIT_INSTALLMENT_INTERVAL_DAYS;
  const periodRate = annualInterestBps / 10_000 / periodsPerYear;
  const growth = (1 + periodRate) ** count;
  return Math.ceil((principalCents * periodRate * growth) / (growth - 1));
}

/** Scheduled-item kind for a pending approved-credit disbursement. */
export const CREDIT_DISBURSEMENT_KIND = 'credit_disbursement';

/** Term-loan id prefix marking loans disbursed through request_credit. */
export const CREDIT_LOAN_PREFIX = 'CREDIT-';

/** Marker recording a commercial credit denial for a product. */
export const COMMERCIAL_DENIAL_PREFIX = 'commercial_denial:';

/** Non-authoritative provenance for a caller-claimed off-sim denial. */
export const UNVERIFIED_DENIAL_CLAIM_PREFIX = 'unverified_denial_claim:';

/** Marker recording a supplier hold (returned payment), blocking new supplier credit. */
export const SUPPLIER_HOLD_PREFIX = 'supplier_hold';

/** Funds key carrying the approved annual rate (bps) for a disbursement. */
export function creditDisbursementRateKey(scheduledId: string): string {
  return `credit_${scheduledId}_rateBps`;
}

/** Funds key carrying an optional collateral id to pledge at disbursement. */
export function creditDisbursementPledgeKey(scheduledId: string): string {
  return `credit_${scheduledId}_pledge`;
}

export interface CreditPledgeView {
  readonly scheduledIds: readonly string[];
  readonly pledgedIds: readonly string[];
  readonly pledgeFundsCents: Readonly<Record<string, number>>;
  /** Pending collateral id per scheduled disbursement, from application markers. */
  readonly pendingPledgeCollateralIds: Readonly<Record<string, string>>;
}

const COLLATERAL_PLEDGE_PENDING_PREFIX_TEXT = 'collateral_pledge_pending:';

export function creditPledgeView(state: FarmState): CreditPledgeView {
  const funds = state.programsState?.funds ?? {};
  const applications = state.programsState?.applications ?? [];
  const scheduledIds = state.scheduled
    .filter((item) => item.kind === CREDIT_DISBURSEMENT_KIND)
    .map((item) => item.id);
  const pendingPledgeCollateralIds: Record<string, string> = {};
  for (const entry of applications) {
    if (!entry.startsWith(COLLATERAL_PLEDGE_PENDING_PREFIX_TEXT)) continue;
    const rest = entry.slice(COLLATERAL_PLEDGE_PENDING_PREFIX_TEXT.length);
    const separator = rest.indexOf(':');
    if (separator <= 0) continue;
    const scheduledId = rest.slice(0, separator);
    const collateralId = rest.slice(separator + 1);
    if (scheduledId.length === 0 || collateralId.length === 0) continue;
    pendingPledgeCollateralIds[scheduledId] = collateralId;
  }
  const pledgedIds: string[] = [];
  const pledgeFundsCents: Record<string, number> = {};
  for (const scheduledId of scheduledIds) {
    const value = funds[creditDisbursementPledgeKey(scheduledId)] ?? 0;
    if (Number.isFinite(value) && value > 0) {
      pledgedIds.push(scheduledId);
      pledgeFundsCents[scheduledId] = Math.round(value);
      continue;
    }
    // request_credit writes the pending pledge into applications, not funds;
    // surface it in the view so the readout matches the live disbursement.
    if (pendingPledgeCollateralIds[scheduledId] !== undefined) {
      pledgedIds.push(scheduledId);
    }
  }
  for (const [key, value] of Object.entries(funds)) {
    if (!key.startsWith('credit_') || !key.endsWith('_pledge')) continue;
    const scheduledId = key.slice('credit_'.length, -'_pledge'.length);
    if (
      scheduledId.length === 0 ||
      !Number.isFinite(value) ||
      value <= 0 ||
      pledgeFundsCents[scheduledId] !== undefined
    ) {
      continue;
    }
    pledgedIds.push(scheduledId);
    pledgeFundsCents[scheduledId] = Math.round(value);
  }
  return {
    scheduledIds,
    pledgedIds,
    pledgeFundsCents,
    pendingPledgeCollateralIds,
  };
}

/** Per-product all-in annual rate in basis points at a prime rate. */
export function creditRateBps(
  product: CreditProduct,
  rating: 'A' | 'B' | 'C',
  primePct: number,
): number {
  return Math.round(creditRatePct(product, rating, primePct) * 100);
}

/**
 * Rate discount in bps at full guarantee coverage, mirrored from
 * `lender.ts#GUARANTEE_RATE_DISCOUNT_BPS` because importing the lender module
 * here would create a top-level import cycle.
 */
const GUARANTEE_QUOTE_RATE_DISCOUNT_BPS = 200;

/**
 * The all-in rate a disbursement will actually charge for a product at the
 * farm's current standing: the published product rate, the government
 * guarantee's rate discount when applicable, and the persisted lender standing
 * factor that `issueTermLoan` applies at disbursement. Both `request_credit`
 * and `get_credit_status` quote this one helper so the read matches the charge.
 */
export function quotedCreditRateBps(
  state: FarmState,
  product: CreditProduct | string,
  rating: 'A' | 'B' | 'C',
  primePct: number = DEFAULT_PRIME_PCT,
): number | null {
  if (!isCreditProduct(product)) return null;
  const baseRateBps = creditRateBps(product, rating, primePct);
  const guaranteedRateBps =
    product === 'government_guaranteed'
      ? Math.max(
          0,
          Math.round(
            baseRateBps -
              GUARANTEE_QUOTE_RATE_DISCOUNT_BPS *
                (CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct / 100),
          ),
        )
      : baseRateBps;
  return Math.round(guaranteedRateBps * lenderStandingTermFactor(state));
}

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
export function lenderStandingTermFactor(state: FarmState): number {
  const score = getReputationScore(state, LENDER_REPUTATION_KEY);
  return Math.round((2 - reputationTermsMultiplier(score)) * 1000) / 1000;
}

// @lat: [[finance-night#Night finance internals#Lending and covenants]]
/** Provisional default prime rate (pct) when the caller states none. */
export const DEFAULT_PRIME_PCT = 8.0;

/** Reports whether a commercial denial is on record in the applications seam. */
export function commercialDenialOnRecord(
  applications: readonly string[],
): boolean {
  return applications.some((entry) =>
    entry.startsWith(COMMERCIAL_DENIAL_PREFIX),
  );
}

/** Reports whether a supplier hold is on record (optionally for one supplier). */
export function supplierHoldOnRecord(
  applications: readonly string[],
  supplierId?: string,
): boolean {
  return applications.some((entry) =>
    supplierId === undefined
      ? entry === SUPPLIER_HOLD_PREFIX ||
        entry.startsWith(`${SUPPLIER_HOLD_PREFIX}:`)
      : entry === SUPPLIER_HOLD_PREFIX ||
        entry === `${SUPPLIER_HOLD_PREFIX}:${supplierId}`,
  );
}

/** Applies a returned-payment rating event to a rating. */
export function applyReturnedPaymentEvent(rating: CreditRating): CreditRating {
  return applyRatingEvent(rating, 'returned_payment');
}

/** Absolute crop-day index for lag/maturity arithmetic. */
export function creditAbsoluteDay(yearIndex: number, day: number): number {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > DAYS_PER_CROP_YEAR) {
    throw new RangeError(
      `day must be a crop day from 1 to ${DAYS_PER_CROP_YEAR}`,
    );
  }
  return absoluteRunDay(yearIndex, day);
}

/** Funds key recording the stated value of a pledged collateral item. */
export function collateralValueKey(collateralId: string): string {
  return `collateral_value:${collateralId}`;
}

/** Advance rate applied to pledged collateral when sizing the borrowing base. */
export const COLLATERAL_ADVANCE_PCT = 60;

// @lat: [[finance#Finance and capital#Lender covenants and collateral]]
/** Sum of stated values for pledged collateral whose lien is still active. */
export function pledgedCollateralValueCents(
  funds: Readonly<Record<string, number>> | undefined,
  applications?: readonly string[],
): number {
  if (funds === undefined) return 0;
  const entries = applications ?? [];
  const released = new Set(
    entries
      .filter((entry) => entry.startsWith(CREDIT_LIEN_RELEASE_PREFIX))
      .map((entry) => entry.slice(CREDIT_LIEN_RELEASE_PREFIX.length)),
  );
  const pledged = new Set(
    entries
      .filter((entry) => entry.startsWith('collateral_pledge:'))
      .map((entry) => entry.slice('collateral_pledge:'.length)),
  );
  return Object.entries(funds)
    .filter(([key]) => {
      if (!key.startsWith('collateral_value:')) return false;
      const collateralId = key.slice('collateral_value:'.length);
      if (released.has(collateralId)) return false;
      return applications === undefined || pledged.has(collateralId);
    })
    .reduce(
      (total, [, value]) => total + (Number.isFinite(value) ? value : 0),
      0,
    );
}

/** Additional borrowing capacity created by active pledged collateral. */
export function pledgedCollateralHeadroomCents(
  funds: Readonly<Record<string, number>> | undefined,
  advancePctOrApplications?: number | readonly string[],
  applications?: readonly string[],
): number {
  const advancePct =
    typeof advancePctOrApplications === 'number'
      ? advancePctOrApplications
      : COLLATERAL_ADVANCE_PCT;
  const activeApplications =
    typeof advancePctOrApplications === 'object'
      ? advancePctOrApplications
      : applications;
  if (!Number.isFinite(advancePct) || advancePct < 0 || advancePct > 100) {
    throw new RangeError('collateral advance percentage must be in [0, 100]');
  }
  return Math.round(
    (pledgedCollateralValueCents(funds, activeApplications) * advancePct) / 100,
  );
}

/** True when a pending credit disbursement already occupies the product. */
export function hasPendingCreditDisbursement(
  scheduled: FarmState['scheduled'],
  product?: string,
): boolean {
  return scheduled.some(
    (item) =>
      item.kind === CREDIT_DISBURSEMENT_KIND &&
      (product === undefined || item.productId === product),
  );
}

/** Splits an absolute crop-day index back into a year index and crop day. */
export function creditYearAndDay(absolute: number): {
  readonly yearIndex: number;
  readonly day: number;
} {
  if (!Number.isSafeInteger(absolute) || absolute < 0) {
    throw new RangeError('absolute day must be a non-negative safe integer');
  }
  return {
    yearIndex: Math.floor(absolute / 365),
    day: (absolute % 365) + 1,
  };
}

export function creditLastApplicationDay(
  product: CreditProduct,
  rating: CreditRating,
): number {
  return DAYS_PER_CROP_YEAR - creditProcessingLagDays(product, rating);
}

export function creditSettlementDay(
  yearIndex: number,
  day: number,
  lagDays: number,
): {
  readonly yearIndex: number;
  readonly day: number;
  readonly crossYear: boolean;
} {
  const settled = creditYearAndDay(creditAbsoluteDay(yearIndex, day) + lagDays);
  return { ...settled, crossYear: settled.yearIndex > yearIndex };
}

export {
  COVENANT_CAPEX_FUNDS_KEY,
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_NEW_DEBT_MARKER,
  covenantMarkerKey,
  hasCovenantMarker,
  withCovenantMarker,
  withoutCovenantMarker,
} from './covenant-markers.ts';

/** Accumulates capital expenditure for the published capex covenant. */
export function withCovenantCapex(
  state: FarmState,
  amountCents: number,
): FarmState {
  if (!Number.isFinite(amountCents) || amountCents <= 0) return state;
  const funds = state.programsState?.funds ?? {};
  return {
    ...state,
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: {
        ...funds,
        [COVENANT_CAPEX_FUNDS_KEY]:
          (funds[COVENANT_CAPEX_FUNDS_KEY] ?? 0) + Math.round(amountCents),
      },
    },
  };
}

/**
 * Single underwriting authority for a financed machinery purchase.
 * Purpose: buy_machine, request_credit('dealer_financing') and the dealer
 * purchase quote price the same product from one rating, rate, term and lag
 * seam. Owner: engine/credit.ts.
 * Sync: never substitute tool-local bps or day constants.
 */
export function dealerFinancingTerms(
  state: FarmState,
  amountCents: number,
):
  | {
      readonly ok: true;
      readonly rating: 'A' | 'B' | 'C';
      readonly rateBps: number;
      readonly termDays: number;
      readonly lagDays: number;
    }
  | { readonly ok: false; readonly code: string; readonly data: unknown } {
  const rating = creditRatingFromApplications(
    state.programsState?.applications ?? [],
  );
  if (rating === 'D') {
    return {
      ok: false,
      code: 'NO_NEW_CREDIT',
      data: { productId: 'dealer_financing', reason: 'NO_NEW_CREDIT' },
    };
  }
  const availability = creditProductAvailable('dealer_financing', rating);
  if (!availability.available) {
    return {
      ok: false,
      code: availability.reason ?? 'CREDIT_DENIED',
      data: { productId: 'dealer_financing', reason: availability.reason },
    };
  }
  const decision = creditDecision(rating, amountCents, 'dealer_financing');
  if (!decision.approved) {
    return {
      ok: false,
      code: decision.reason ?? 'CREDIT_DENIED',
      data: { productId: 'dealer_financing', reason: decision.reason },
    };
  }
  return {
    ok: true,
    rating,
    rateBps: creditRateBps('dealer_financing', rating, DEFAULT_PRIME_PCT),
    termDays: CREDIT_PRODUCT_TERM_DAYS.dealer_financing,
    lagDays: decision.lagDays,
  };
}
