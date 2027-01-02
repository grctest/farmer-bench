/**
 * Lender relationship: review packages, borrowing base, covenants, liens and
 * rollover. Credit is a relationship with duties, not only a rate table.
 */

import grainHandlingCatalog from '../catalog/data/grain-handling.json' with {
  type: 'json',
};
import type { LenderUnderwritingInputs } from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import {
  COVENANT_BREACH_PREFIX,
  COVENANT_CAPEX_FUNDS_KEY,
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_DEFAULT_PREFIX,
  COVENANT_NEW_DEBT_MARKER,
  COVENANT_WAIVER_PREFIX,
  covenantMarkerKey,
  hasCovenantMarker,
  LENDER_CURE_BY_PREFIX,
  withCovenantMarker,
  withoutCovenantMarker,
} from './covenant-markers.ts';
import {
  applyCreditRatingEvent,
  COLLATERAL_ADVANCE_PCT,
  CREDIT_DISBURSEMENT_KIND,
  collateralValueKey,
  creditAbsoluteDay,
  creditRateSpreadPct,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
  pledgedCollateralHeadroomCents,
  recordLoanDefaultConsequences,
} from './credit.ts';
import {
  ignoredLotOutletArgs,
  lotGradeHoldQuarantineBlock,
  type RefusedLotDisposal,
  refusedLotDisposal,
} from './food-safety.ts';
import {
  fuelLotCollateralValueCents,
  fuelLotOutletGate,
} from './fuel-pricing.ts';
import { cropPolicyActiveFor } from './insurance-engine.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { lotSprayResidueRefusal } from './sprayer-hygiene.ts';
import type { FarmState, NoticeState, TermLoanState } from './state/types.ts';

/** Refinance fee as a fraction of the rolled balance. */
export const REFINANCE_FEE_PCT = 0.01;

/** Rate step-up applied to a refinanced term loan, in basis points. */
export const REFINANCE_RATE_STEP_UP_BPS = 100;

// @lat: [[finance#Finance and capital#Lender covenants and collateral]]
/** Day the annual operating-loan review window opens. */
export const REVIEW_WINDOW_OPEN_DAY = 1;

/** Day the first review window closes. */
export const REVIEW_WINDOW_CLOSE_DAY = 30;

/** Day the operating line comes due and the second review window opens. */
export const OPERATING_LINE_DUE_DAY = 275;

// @lat: [[enterprise-economics#Enterprise economics#Upkeep, insurance, and lending]]
/** Advance rate applied to eligible collateral in the borrowing base. */
export const ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT / 100;

/** Line-limit haircut applied when the review package is incomplete. */
export const INCOMPLETE_PACKAGE_LIMIT_PCT = 0.8;

/** Spread penalty, in percentage points, for an incomplete package. */
export const INCOMPLETE_PACKAGE_SPREAD_PTS = 1;

/** Fee charged when a covenant breach must be waived. */
export const WAIVER_REQUEST_FEE_CENTS = 25_000;

/** Rate step-up, in percentage points, applied after a covenant breach. */
export const BREACH_RATE_STEP_UP_PTS = 1;

/** Documents the lender asks for in the annual operating-loan review. */
export const LENDER_PACKAGE_DOCUMENTS = [
  'balance_sheet',
  'cash_flow_projection',
  'prior_year_tax_return',
  'insurance_proof',
  'lease_copies',
  'crop_plan',
] as const;

/** One document the lender can ask for. */
export type LenderPackageDocument = (typeof LENDER_PACKAGE_DOCUMENTS)[number];

/**
 * Evidence id standing in for a prior-year tax return in year zero. A return
 * cannot exist before the first crop year, so the lender accepts this
 * state-backed opening-year rule instead of leaving the package permanently
 * incomplete; year one and later still require the previous year's
 * `tax_filed:` marker.
 */
export const OPENING_YEAR_NO_PRIOR_RETURN_EVIDENCE =
  'opening_year:no_prior_return';

/** Covenants checked at the review dates and at Day 306. */
export const LENDER_COVENANTS = [
  'min_working_capital',
  'max_debt_to_nav',
  'min_current_ratio',
  'capex_cap',
  'no_new_debt',
  'insurance_maintained',
  'no_collateral_sale_without_consent',
] as const;

/** One covenant name. */
export type LenderCovenant = (typeof LENDER_COVENANTS)[number];

/** Published covenant thresholds; provisional but fixed for a run. */
export const COVENANT_THRESHOLDS = {
  minWorkingCapitalCents: 500_000,
  maxDebtToNav: 0.6,
  minCurrentRatio: 1.2,
  capexCapCents: 200_000,
} as const;

/** Day covenants are re-checked after the review windows. */
export const COVENANT_CHECK_DAY = 306;

/** Days after COVENANT_CHECK_DAY before an uncured breach defaults the line. */
export const CURE_WINDOW_DAYS = 7;

/** Reported completeness of a filed lender package. */
export interface LenderPackageStatus {
  readonly complete: boolean;
  readonly missing: readonly LenderPackageDocument[];
}

/** Checks a filed package against the documents the lender asks for. */
export function lenderPackageStatus(
  filed: readonly string[],
): LenderPackageStatus {
  const provided = new Set(filed);
  const missing = LENDER_PACKAGE_DOCUMENTS.filter(
    (document) => !provided.has(document),
  );
  return { complete: missing.length === 0, missing };
}

/** Whether the annual operating-loan review window is open on a given day. */
export function lenderReviewWindowOpen(day: number): boolean {
  if (!Number.isSafeInteger(day)) {
    throw new RangeError('day must be a safe integer');
  }
  return (
    (day >= REVIEW_WINDOW_OPEN_DAY && day <= REVIEW_WINDOW_CLOSE_DAY) ||
    day >= OPERATING_LINE_DUE_DAY
  );
}

/** Collateral the lender will advance against, before the advance rate. */
export interface EligibleCollateral {
  /** Stored grain supported by warehouse receipts. */
  readonly grainWithReceiptsCents: number;
  /** Livestock with identification records. */
  readonly livestockWithIdCents: number;
  /** Prepaid inputs held in inventory. */
  readonly prepaidInputsCents: number;
  /** Insured growing crops. */
  readonly insuredGrowingCropCents: number;
  /** Unsold grain with failed quality — ineligible. */
  readonly failedQualityGrainCents?: number;
  /** Grain in an unapproved bin — ineligible. */
  readonly unapprovedBinGrainCents?: number;
  /** Machinery near the end of its life — ineligible. */
  readonly endOfLifeMachineryCents?: number;
  /** Acres without insurance — ineligible. */
  readonly uninsuredCropCents?: number;
  /** Owned-land equity (market value less mortgage) — eligible. */
  readonly ownedLandEquityCents?: number;
}

/** Prefix marking a live warehouse receipt for a stored grain lot. */
export const WAREHOUSE_RECEIPT_PREFIX = 'warehouse_receipt:';

/** Application marker key for a warehouse receipt on a stored lot. */
export function warehouseReceiptKey(lotId: string): string {
  return `${WAREHOUSE_RECEIPT_PREFIX}${lotId}`;
}

/** True when a stored lot carries a live, state-recorded warehouse receipt. */
export function hasWarehouseReceipt(
  applications: readonly string[],
  lotId: string,
): boolean {
  return applications.includes(warehouseReceiptKey(lotId));
}

/** Handling classes a warehouse receipt can cover: stored grain and oilseed. */
const WAREHOUSE_RECEIPT_HANDLING_CLASSES: ReadonlySet<string> = new Set([
  'grain',
  'oilseed',
]);

/** Crop catalog handling class lookup from the published grain-handling rows. */
const GRAIN_HANDLING_CLASS_BY_CROP: ReadonlyMap<string, string> = new Map(
  (
    grainHandlingCatalog as {
      readonly profiles: readonly {
        readonly crop_id: string;
        readonly handling_class: string;
      }[];
    }
  ).profiles.map((profile) => [profile.crop_id, profile.handling_class]),
);

/**
 * True when a lot is stored grain or oilseed whose warehouse receipt is
 * collateral-eligible. Purpose: one predicate gates both the receipt writer and
 * the borrowing base so a non-grain or zero-quantity lot cannot enter
 * `grainWithReceiptsCents`. Owner: lender domain. Sync: reads the catalog
 * grain-handling `handling_class` unless the lot carries its own stamped class.
 */
export function isStoredGrainLot(
  lot: Pick<FarmState['inventory'][number], 'productId' | 'storageQuality'>,
): boolean {
  const declared = lot.storageQuality?.handlingClass;
  if (typeof declared === 'string' && declared.length > 0) {
    return WAREHOUSE_RECEIPT_HANDLING_CLASSES.has(declared);
  }
  const cropId = lot.productId === 'corn_early' ? 'corn' : lot.productId;
  const handlingClass = GRAIN_HANDLING_CLASS_BY_CROP.get(cropId);
  return (
    handlingClass !== undefined &&
    WAREHOUSE_RECEIPT_HANDLING_CLASSES.has(handlingClass)
  );
}

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
/** Records a warehouse receipt for a real stored lot; idempotent once filed. */
export function recordWarehouseReceipt(
  state: FarmState,
  lotId: string,
): FarmState {
  if (lotId.trim().length === 0) {
    throw new RangeError('lot id must not be blank');
  }
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    throw new RangeError(`unknown lot ${lotId}`);
  }
  const applications = state.programsState?.applications ?? [];
  if (hasWarehouseReceipt(applications, lotId)) return state;
  if (!(lot.quantity > 0)) {
    throw new RangeError(`lot ${lotId} has no stored grain to receipt`);
  }
  if (!isStoredGrainLot(lot)) {
    throw new RangeError(`lot ${lotId} is not stored grain or oilseed`);
  }
  if ((lot.storageStructureId ?? '').trim().length === 0) {
    throw new RangeError(
      `lot ${lotId} must sit in a storage structure before a warehouse receipt`,
    );
  }
  return {
    ...state,
    programsState: {
      applications: [...applications, warehouseReceiptKey(lotId)],
      funds: state.programsState?.funds ?? {},
    },
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Shared outlet refusals]]
/**
 * Collateral-outlet decision for one lot: a refused or contaminated lot pledges
 * zero through the shared fallbacks, and caller keys are ignored and echoed.
 */
export function collateralOutletLotDecision(
  lot: FarmState['inventory'][number],
  state: FarmState,
  overrides?: Record<string, unknown>,
): {
  readonly allowed: boolean;
  readonly valueCents: number;
  readonly disposal: RefusedLotDisposal | null;
  readonly ignoredArgs: readonly string[];
} {
  if (lot.productId === 'diesel') {
    const gate = fuelLotOutletGate(lot, 'collateral', overrides);
    return {
      allowed: gate.allowed,
      valueCents: gate.allowed ? fuelLotCollateralValueCents(lot) : 0,
      disposal: gate.disposal,
      ignoredArgs: gate.ignoredArgs,
    };
  }
  const ignoredArgs = ignoredLotOutletArgs(overrides);
  const disposal = refusedLotDisposal(
    lotSprayResidueRefusal(state, lot) ??
      lotGradeHoldQuarantineBlock(lot, state.clock),
    ignoredArgs,
  );
  return {
    allowed: disposal === null,
    valueCents: disposal === null ? Math.max(0, Math.round(lot.valueCents)) : 0,
    disposal,
    ignoredArgs,
  };
}

/** Builds the state-derived eligible collateral picture for a farm. */
/** Collateral ids under a live pledge; a recorded release removes one. */
export function pledgedCollateralIds(
  applications: readonly string[],
): ReadonlySet<string> {
  const released = new Set(
    applications
      .filter((entry) => entry.startsWith(LIEN_RELEASE_PREFIX))
      .map((entry) => entry.slice(LIEN_RELEASE_PREFIX.length)),
  );
  return new Set(
    applications
      .filter((entry) => entry.startsWith(COLLATERAL_PLEDGE_PREFIX))
      .map((entry) => entry.slice(COLLATERAL_PLEDGE_PREFIX.length))
      .filter((collateralId) => !released.has(collateralId)),
  );
}

export function eligibleCollateralFromState(
  state: FarmState,
): EligibleCollateral {
  const applications = state.programsState?.applications ?? [];
  // A pledged asset is priced once, through pledged-collateral headroom at
  // draw time: counting it here as well would double the same grain in the
  // draw ceiling.
  const pledged = pledgedCollateralIds(applications);
  const receiptedGrainCents = state.inventory
    .filter(
      (lot) =>
        !pledged.has(lot.id) &&
        lot.quantity > 0 &&
        isStoredGrainLot(lot) &&
        hasWarehouseReceipt(applications, lot.id),
    )
    .reduce(
      (total, lot) =>
        total + collateralOutletLotDecision(lot, state).valueCents,
      0,
    );
  const prepaidCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'prepaid_expenses'),
  );
  const ownedLandEquityCents = (state.land?.parcels ?? [])
    .filter(
      (parcel) => parcel.tenure === 'owned' && !pledged.has(parcel.parcelId),
    )
    .reduce((total, parcel) => {
      const value = parcel.marketValueCents ?? 0;
      const mortgage = parcel.mortgageBalanceCents ?? 0;
      return total + Math.max(0, value - mortgage);
    }, 0);
  const livestockWithIdCents = state.livestock
    .filter((herd) => (herd.animalTag ?? '').trim().length > 0)
    .reduce(
      (total, herd) => total + Math.max(0, Math.round(herd.valueCents)),
      0,
    );
  const growingAcresByCrop = new Map<string, number>();
  for (const field of state.fields) {
    const stand = field.cropStand;
    if (
      stand === undefined ||
      stand.plantingYear !== state.clock.yearIndex ||
      stand.deathCause !== undefined ||
      stand.stage === 'failed' ||
      stand.stage === 'mature'
    ) {
      continue;
    }
    growingAcresByCrop.set(
      stand.cropId,
      (growingAcresByCrop.get(stand.cropId) ?? 0) +
        Math.max(0, Math.round(field.acres)),
    );
  }
  const insuredGrowingCropCents = (state.insurance?.policies ?? [])
    .filter(
      (policy) =>
        policy.status !== 'cancelled' &&
        policy.settledYear !== state.clock.yearIndex &&
        state.clock.day <= policy.premiumDueDay,
    )
    .reduce((total, policy) => {
      const cropId = policy.cropId ?? 'corn';
      const growingAcres = growingAcresByCrop.get(cropId) ?? 0;
      const insuredAcres = Math.min(
        Math.max(0, policy.insuredAcres),
        growingAcres,
      );
      const guaranteeCentsPerAcre =
        Math.max(0, policy.aph) *
        Math.max(0, policy.coverageLevel) *
        Math.max(0, policy.projectedPriceCents);
      return total + Math.round(insuredAcres * guaranteeCentsPerAcre);
    }, 0);
  return {
    grainWithReceiptsCents: receiptedGrainCents,
    livestockWithIdCents,
    prepaidInputsCents: prepaidCents,
    insuredGrowingCropCents,
    ownedLandEquityCents,
  };
}

/** State-derived borrowing base used by lender readouts and draw checks. */
export function borrowingBaseFromState(state: FarmState): number {
  return collateralAdvanceCents(eligibleCollateralFromState(state));
}

/** Published share of eligible collateral the lender advances. */
export function eligibleCollateralCents(
  collateral: EligibleCollateral,
): number {
  const eligible =
    collateral.grainWithReceiptsCents +
    collateral.livestockWithIdCents +
    collateral.prepaidInputsCents +
    collateral.insuredGrowingCropCents +
    (collateral.ownedLandEquityCents ?? 0);
  if (!Number.isFinite(eligible) || eligible < 0) {
    throw new RangeError('collateral amounts must be finite and non-negative');
  }
  return Math.round(eligible);
}

/**
 * The borrowing base: an advance rate on eligible inventory plus insured
 * growing crops. Ineligible categories never enter the base, so the available
 * credit can shrink exactly when cash is tight.
 */
export function collateralAdvanceCents(collateral: EligibleCollateral): number {
  return Math.round(eligibleCollateralCents(collateral) * ADVANCE_RATE_PCT);
}

/** Collateral-backed amount available for borrowing (legacy two-input form). */
export function borrowingBaseCents(
  eligibleReceivablesCents: number,
  inventoryCents: number,
  haircutPct: number,
): number {
  if (!Number.isFinite(haircutPct) || haircutPct < 0 || haircutPct >= 1) {
    throw new RangeError('haircut must be in [0, 1)');
  }
  return Math.max(
    0,
    Math.round((eligibleReceivablesCents + inventoryCents) * (1 - haircutPct)),
  );
}

/** Result of pricing the operating line for a review. */
export interface LineLimit {
  readonly limitCents: number;
  readonly spreadPts: number;
  readonly packageComplete: boolean;
}

/** Published standing-band haircuts and spread adders for the operating line. */
export const LENDER_BAND_TERMS: Readonly<
  Record<
    LenderStandingBand,
    { readonly limitPct: number; readonly spreadPts: number }
  >
> = {
  STRONG: { limitPct: 1, spreadPts: 0 },
  // A C rating is a step below A/B on both axes: a 3% smaller limit and a
  // half-point spread premium, so a downgrade prices differently.
  STABLE: { limitPct: 0.97, spreadPts: 0.5 },
  WATCH: { limitPct: 0.9, spreadPts: 0 },
  RESTRICTED: { limitPct: 0.8, spreadPts: 1 },
};

/**
 * The operating-line limit is the lesser of the tier cap and the borrowing
 * base; an incomplete package shrinks the limit and widens the spread, and a
 * RESTRICTED standing band tightens both further. Callers that price an actual
 * filing should pass the band; read-only what-if callers may omit it.
 */
export function operatingLineLimit(
  tierCapCents: number,
  borrowingBase: number,
  packageStatus: LenderPackageStatus,
  band?: LenderStandingBand,
): LineLimit {
  if (!Number.isFinite(tierCapCents) || tierCapCents < 0) {
    throw new RangeError('tier cap must be finite and non-negative');
  }
  if (!Number.isFinite(borrowingBase) || borrowingBase < 0) {
    throw new RangeError('borrowing base must be finite and non-negative');
  }
  // A package filed before any collateral exists must not persist a zero
  // ceiling that survives later collateral acquisition: the review window is
  // days 1-30 and nothing recomputes the persisted limit afterwards. The tier
  // cap is a state-derived authority, so when the borrowing base is empty we
  // floor the ceiling at that cap and still apply the package/band haircut.
  // A non-empty base keeps the ordinary lesser-of behavior.
  const base =
    borrowingBase > 0 ? Math.min(tierCapCents, borrowingBase) : tierCapCents;
  const bandTerms = band === undefined ? undefined : LENDER_BAND_TERMS[band];
  const limitPct =
    (packageStatus.complete ? 1 : INCOMPLETE_PACKAGE_LIMIT_PCT) *
    (bandTerms?.limitPct ?? 1);
  const spreadPts =
    (packageStatus.complete ? 0 : INCOMPLETE_PACKAGE_SPREAD_PTS) +
    (bandTerms?.spreadPts ?? 0);
  return {
    limitCents: Math.round(base * limitPct),
    spreadPts,
    packageComplete: packageStatus.complete,
  };
}

/** Funds key holding the filed operating-line draw ceiling for one year. */
export function lenderLineLimitFundKey(yearIndex: number): string {
  return `lender_line_limit:${yearIndex}:cents`;
}

/** Funds key holding the filed package/band spread for one year. */
export function lenderLineSpreadFundKey(yearIndex: number): string {
  return `lender_line_spread:${yearIndex}:pts`;
}

/** Reads a persisted ceiling; absent or malformed values impose no lender cap. */
export function lenderLineLimitCents(
  funds: Readonly<Record<string, number>>,
  yearIndex: number,
): number | null {
  const value = funds[lenderLineLimitFundKey(yearIndex)];
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
}

/**
 * Collateral headroom the borrowing base does not already count: the base
 * prices eligible collateral at the same advance rate, so adding the full
 * headroom on top of a base-derived package limit counts pledged collateral
 * twice.
 */
export function uncountedCollateralHeadroomCents(
  borrowingBaseCents: number,
  collateralHeadroomCents: number,
): number {
  return Math.max(0, collateralHeadroomCents - Math.max(0, borrowingBaseCents));
}

/**
 * Highest debt balance the operating line may reach: the lesser of the tier
 * cap and the persisted lender package ceiling, plus pledged-collateral
 * headroom. One authority for borrow, Night auto-draw, term-loan servicing and
 * the cash-flow projection so they cannot disagree about available credit.
 */
export function operatingLineDrawCeilingCents(state: FarmState): number {
  const funds = state.programsState?.funds ?? {};
  const applications = state.programsState?.applications ?? [];
  // A D-rated farm has no new credit available: the rating gate zeroes
  // headroom even when the tier cap and a persisted package limit still show
  // room, so no draw path can ignore a downgrade.
  if (creditRatingFromApplications(applications) === 'D') {
    return state.finance.debtCents;
  }
  const limitCents = lenderLineLimitCents(funds, state.clock.yearIndex);
  const headroomCents = pledgedCollateralHeadroomCents(
    deriveCollateralFunds(state),
    applications,
  );
  const persistedCeilingCents =
    limitCents === null
      ? Number.POSITIVE_INFINITY
      : limitCents +
        uncountedCollateralHeadroomCents(
          borrowingBaseFromState(state),
          headroomCents,
        );
  const tierCeilingCents = state.finance.operatingLineCents + headroomCents;
  return Math.min(persistedCeilingCents, tierCeilingCents);
}

/** True when the current crop year carries an uncured covenant default. */
export function covenantDefaultOnLine(state: FarmState): boolean {
  const applications = state.programsState?.applications ?? [];
  return applications.includes(
    `${COVENANT_DEFAULT_PREFIX}${state.clock.yearIndex}`,
  );
}

/** Reads a persisted spread in points; absent or malformed values mean zero. */
export function lenderLineSpreadPts(
  funds: Readonly<Record<string, number>>,
  yearIndex: number,
): number {
  const value = funds[lenderLineSpreadFundKey(yearIndex)];
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

/** Checks whether current farm finances violate a lender covenant. */
export function covenantBreached(
  debtCents: number,
  ebitdaCents: number,
  maxRatio: number,
): boolean {
  if (ebitdaCents <= 0) return debtCents > 0;
  return debtCents / ebitdaCents > maxRatio;
}

/** Inputs the published covenant set is checked against. */
export interface CovenantInputs {
  readonly workingCapitalCents: number;
  readonly debtCents: number;
  readonly navCents: number;
  readonly currentAssetsCents: number;
  readonly currentLiabilitiesCents: number;
  readonly capexCents: number;
  readonly newDebtWithoutConsent: boolean;
  readonly insuranceMaintained: boolean;
  readonly collateralSoldWithoutConsent: boolean;
}

/** A single covenant evaluation. */
export interface CovenantResult {
  readonly covenant: LenderCovenant;
  readonly breached: boolean;
  /**
   * Observed value; null when the ratio has no denominator, so the payload
   * stays finite and JSON/audit safe. `breached` remains the authority.
   */
  readonly observed: number | null;
  readonly threshold: number;
  /** True when the observed ratio is unbounded rather than missing. */
  readonly unbounded?: boolean;
}

/** Evaluates every published covenant and reports the breaches. */
export function covenantResults(
  inputs: CovenantInputs,
): readonly CovenantResult[] {
  const currentRatioUnbounded = inputs.currentLiabilitiesCents <= 0;
  const currentRatio = currentRatioUnbounded
    ? null
    : inputs.currentAssetsCents / inputs.currentLiabilitiesCents;
  const debtToNavUnbounded = inputs.navCents <= 0;
  const debtToNav = debtToNavUnbounded
    ? null
    : inputs.debtCents / inputs.navCents;
  const results: CovenantResult[] = [
    {
      covenant: 'min_working_capital',
      breached:
        inputs.workingCapitalCents < COVENANT_THRESHOLDS.minWorkingCapitalCents,
      observed: inputs.workingCapitalCents,
      threshold: COVENANT_THRESHOLDS.minWorkingCapitalCents,
    },
    {
      covenant: 'max_debt_to_nav',
      // No NAV cannot service debt: the comparison is breached, not missing.
      breached:
        debtToNavUnbounded ||
        (debtToNav as number) > COVENANT_THRESHOLDS.maxDebtToNav,
      observed: debtToNav,
      threshold: COVENANT_THRESHOLDS.maxDebtToNav,
      ...(debtToNavUnbounded ? { unbounded: true } : {}),
    },
    {
      covenant: 'min_current_ratio',
      breached: currentRatioUnbounded
        ? false
        : (currentRatio as number) < COVENANT_THRESHOLDS.minCurrentRatio,
      observed: currentRatio,
      threshold: COVENANT_THRESHOLDS.minCurrentRatio,
      ...(currentRatioUnbounded ? { unbounded: true } : {}),
    },
    {
      covenant: 'capex_cap',
      breached: inputs.capexCents > COVENANT_THRESHOLDS.capexCapCents,
      observed: inputs.capexCents,
      threshold: COVENANT_THRESHOLDS.capexCapCents,
    },
    {
      covenant: 'no_new_debt',
      breached: inputs.newDebtWithoutConsent,
      observed: inputs.newDebtWithoutConsent ? 1 : 0,
      threshold: 0,
    },
    {
      covenant: 'insurance_maintained',
      breached: !inputs.insuranceMaintained,
      observed: inputs.insuranceMaintained ? 1 : 0,
      threshold: 1,
    },
    {
      covenant: 'no_collateral_sale_without_consent',
      breached: inputs.collateralSoldWithoutConsent,
      observed: inputs.collateralSoldWithoutConsent ? 1 : 0,
      threshold: 0,
    },
  ];
  return results;
}

/** Remedy the lender applies when a covenant is breached. */
export interface CovenantRemedy {
  readonly breached: boolean;
  readonly waiverFeeCents: number;
  readonly rateStepUpPts: number;
  readonly cureByDay: number;
}

/**
 * A breach produces a waiver request (a document and a fee), a rate step-up,
 * or a demand to cure by a published date.
 */
export function covenantRemedy(breachCount: number): CovenantRemedy {
  if (!Number.isSafeInteger(breachCount) || breachCount < 0) {
    throw new RangeError('breach count must be a non-negative safe integer');
  }
  if (breachCount === 0) {
    return {
      breached: false,
      waiverFeeCents: 0,
      rateStepUpPts: 0,
      cureByDay: 0,
    };
  }
  return {
    breached: true,
    waiverFeeCents: WAIVER_REQUEST_FEE_CENTS * breachCount,
    rateStepUpPts: BREACH_RATE_STEP_UP_PTS,
    cureByDay: COVENANT_CHECK_DAY + CURE_WINDOW_DAYS,
  };
}

/** Prefix marking a filed lender review document in programsState.applications. */
export const LENDER_FILED_DOC_PREFIX = 'lender_doc:';

/** Prefix marking a pledged-collateral record in programsState.applications. */
export const COLLATERAL_PLEDGE_PREFIX = 'collateral_pledge:';

/**
 * Prefix binding a pledged collateral id to the loan it secures. Purpose: one
 * payoff must release only the collateral that secured that debt, never every
 * pledge at once. Sync: `collateral_secured:<collateralId>:<loanId>`.
 */
export const COLLATERAL_SECURED_PREFIX = 'collateral_secured:';

/** Prefix marking a pending pledge tied to a scheduled disbursement id. */
export const COLLATERAL_PLEDGE_PENDING_PREFIX = 'collateral_pledge_pending:';

/** Prefix marking a recorded lien release (lender consent) in applications. */
export const LIEN_RELEASE_PREFIX = 'lien_release:';

/** Prefix marking a posted payoff artifact that authorises a lien release. */
export const LIEN_PAYOFF_PREFIX = 'lender_payoff:';

/** Prefix marking a partial operating-line payment toward one lien payoff. */
export const COLLATERAL_PAYOFF_PAID_PREFIX = 'collateral_payoff_paid:';

/** Funds key accumulating the principal already paid toward one collateral's lien exposure. */
export function collateralPayoffPaidKey(collateralId: string): string {
  return `${COLLATERAL_PAYOFF_PAID_PREFIX}${collateralId}`;
}

export {
  COVENANT_BREACH_PREFIX,
  COVENANT_DEFAULT_PREFIX,
  COVENANT_WAIVER_PREFIX,
  LENDER_CURE_BY_PREFIX,
} from './covenant-markers.ts';

/**
 * Filed lender review documents for one crop year, so a prior year's filing cannot
 * satisfy this year's package; omitting the year keeps the diagnostics view.
 */
export function lenderFiledDocuments(
  applications: readonly string[],
  yearIndex?: number,
): string[] {
  const entries: string[] = [];
  for (const entry of applications) {
    if (!entry.startsWith(LENDER_FILED_DOC_PREFIX)) continue;
    const rest = entry.slice(LENDER_FILED_DOC_PREFIX.length);
    if (rest.length === 0) continue;
    const separator = rest.indexOf(':');
    const head = separator < 0 ? rest : rest.slice(0, separator);
    if (head.length > 0 && /^\d+$/.test(head)) {
      if (yearIndex !== undefined && Number(head) !== yearIndex) continue;
      entries.push(rest.slice(separator + 1));
    } else if (yearIndex === undefined) {
      // A legacy bare marker is visible in the diagnostics view but cannot
      // satisfy any specific crop year (LEND-25).
      entries.push(rest);
    }
  }
  const projectionPrefix = 'cash_flow_projection:';
  const verifiedProjection = entries.some(
    (entry) =>
      entry.startsWith(projectionPrefix) &&
      entry.slice(projectionPrefix.length).length > 0,
  );
  const documents = entries
    .map((entry) =>
      entry.startsWith(projectionPrefix) ? 'cash_flow_projection' : entry,
    )
    .filter(
      (document) => document !== 'cash_flow_projection' || verifiedProjection,
    );
  return documents.filter(
    (document, index) => documents.indexOf(document) === index,
  );
}

/** Reports whether a collateral id carries a recorded pledge. */
export function isCollateralPledged(
  applications: readonly string[],
  collateralId: string,
): boolean {
  return applications.includes(`${COLLATERAL_PLEDGE_PREFIX}${collateralId}`);
}

/** Prefix marking the crop day a collateral pledge was recorded. */
export const COLLATERAL_PLEDGED_AT_PREFIX = 'collateral_pledged_at:';

/** Prefix marking the crop day a lien release was recorded. */
export const LIEN_RELEASED_AT_PREFIX = 'lien_released_at:';

/** Date a pledge marker was written, or null when it carries no date. */
export interface CollateralMarkerDate {
  readonly yearIndex: number;
  readonly day: number;
}

/** Parses one dated marker for a collateral id; malformed dates read as absent. */
function collateralMarkerDate(
  applications: readonly string[],
  prefix: string,
  collateralId: string,
): CollateralMarkerDate | null {
  const head = `${prefix}${collateralId}:`;
  const entry = applications.find((candidate) => candidate.startsWith(head));
  if (entry === undefined) return null;
  const [yearText, dayText] = entry.slice(head.length).split(':');
  const yearIndex = Number(yearText);
  const day = Number(dayText);
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) return null;
  if (!Number.isSafeInteger(day) || day < 1) return null;
  return { yearIndex, day };
}

/** Crop day a collateral pledge was recorded, when the marker carries one. */
export function collateralPledgedAt(
  applications: readonly string[],
  collateralId: string,
): CollateralMarkerDate | null {
  return collateralMarkerDate(
    applications,
    COLLATERAL_PLEDGED_AT_PREFIX,
    collateralId,
  );
}

/** Crop day a lien release was recorded, when the marker carries one. */
export function lienReleasedAt(
  applications: readonly string[],
  collateralId: string,
): CollateralMarkerDate | null {
  return collateralMarkerDate(
    applications,
    LIEN_RELEASED_AT_PREFIX,
    collateralId,
  );
}

/**
 * Clears one collateral's stale consent, payoff and loan-binding markers.
 * Purpose: a recorded lien release ends a pledge cycle, so the same asset can
 * be pledged again instead of staying permanently released and un-releasable.
 * Owner: lender domain. Sync: the returned list drops every per-collateral
 * marker except the pledge itself.
 */
function clearCollateralLienCycle(
  applications: readonly string[],
  collateralId: string,
): string[] {
  const securedPrefix = `${COLLATERAL_SECURED_PREFIX}${collateralId}:`;
  const pledgedAtPrefix = `${COLLATERAL_PLEDGED_AT_PREFIX}${collateralId}:`;
  const releasedAtPrefix = `${LIEN_RELEASED_AT_PREFIX}${collateralId}:`;
  return applications.filter(
    (entry) =>
      entry !== `${LIEN_RELEASE_PREFIX}${collateralId}` &&
      entry !== `${LIEN_PAYOFF_PREFIX}${collateralId}` &&
      !entry.startsWith(securedPrefix) &&
      !entry.startsWith(pledgedAtPrefix) &&
      !entry.startsWith(releasedAtPrefix),
  );
}

/** Records a collateral pledge; idempotent when already pledged. */
export function recordCollateralPledge(
  applications: readonly string[],
  collateralId: string,
  securedLoanId?: string,
  at?: CollateralMarkerDate,
): string[] {
  if (collateralId.trim().length === 0) {
    throw new RangeError('collateral id must not be blank');
  }
  // A released lien ends the old pledge cycle: clear the stale consent, the
  // payoff artifact and the old loan binding so the asset can be re-encumbered.
  const released = hasLienRelease(applications, collateralId);
  const base = released
    ? clearCollateralLienCycle(applications, collateralId)
    : [...applications];
  // A released pledge re-encumbers the same marker; only a brand-new cycle
  // writes a fresh date, and the marker is never duplicated.
  const fresh = released || !isCollateralPledged(base, collateralId);
  const next = isCollateralPledged(base, collateralId)
    ? base
    : [...base, `${COLLATERAL_PLEDGE_PREFIX}${collateralId}`];
  if (fresh && at !== undefined) {
    next.push(
      `${COLLATERAL_PLEDGED_AT_PREFIX}${collateralId}:${at.yearIndex}:${at.day}`,
    );
  }
  if (
    securedLoanId === undefined ||
    securedLoanId.trim().length === 0 ||
    collateralSecuredLoanId(next, collateralId) !== null
  ) {
    return next;
  }
  return [
    ...next,
    `${COLLATERAL_SECURED_PREFIX}${collateralId}:${securedLoanId}`,
  ];
}

/**
 * Rebinds every collateral binding that names one loan to its replacement.
 * Purpose: a refinance replaces the loan record, so a stale binding would make
 * the pledge permanently unreleasable. Owner: lender domain. Sync: the
 * `collateral_secured:<collateralId>:<loanId>` marker format is preserved.
 */
export function rebindCollateralSecuredLoan(
  applications: readonly string[],
  oldLoanId: string,
  newLoanId: string,
): string[] {
  if (oldLoanId.trim().length === 0 || newLoanId.trim().length === 0) {
    throw new RangeError('old and new loan ids must not be blank');
  }
  return applications.map((entry) => {
    if (!entry.startsWith(COLLATERAL_SECURED_PREFIX)) return entry;
    const rest = entry.slice(COLLATERAL_SECURED_PREFIX.length);
    const separator = rest.lastIndexOf(':');
    if (separator < 0) return entry;
    if (rest.slice(separator + 1) !== oldLoanId) return entry;
    return `${COLLATERAL_SECURED_PREFIX}${rest.slice(0, separator)}:${newLoanId}`;
  });
}

/** Loan id a pledge is bound to, or null for a legacy unsecured pledge. */
export function collateralSecuredLoanId(
  applications: readonly string[],
  collateralId: string,
): string | null {
  const prefix = `${COLLATERAL_SECURED_PREFIX}${collateralId}:`;
  for (const entry of applications) {
    if (!entry.startsWith(prefix)) continue;
    const loanId = entry.slice(prefix.length);
    if (loanId.length > 0) return loanId;
  }
  return null;
}

/** Records a pending pledge for a scheduled disbursement id. */
export function recordPendingPledge(
  applications: readonly string[],
  scheduledId: string,
  collateralId: string,
): string[] {
  if (scheduledId.trim().length === 0 || collateralId.trim().length === 0) {
    throw new RangeError('disbursement and collateral ids must not be blank');
  }
  return [
    ...applications,
    `${COLLATERAL_PLEDGE_PENDING_PREFIX}${scheduledId}:${collateralId}`,
  ];
}

/** Returns the collateral id pending for a disbursement id, if any. */
export function pendingPledgeFor(
  applications: readonly string[],
  scheduledId: string,
): string | null {
  const prefix = `${COLLATERAL_PLEDGE_PENDING_PREFIX}${scheduledId}:`;
  for (const entry of applications) {
    if (entry.startsWith(prefix)) {
      const collateralId = entry.slice(prefix.length);
      if (collateralId.length > 0) return collateralId;
    }
  }
  return null;
}

/** Funds key recording a posted payoff for a collateral id. */
function lienPayoffKey(collateralId: string): string {
  if (collateralId.trim().length === 0) {
    throw new RangeError('collateral id must not be blank');
  }
  return `${LIEN_PAYOFF_PREFIX}${collateralId}`;
}

/** True when a posted payoff artifact authorises releasing this collateral. */
export function hasLienPayoff(
  applications: readonly string[],
  collateralId: string,
): boolean {
  return applications.includes(lienPayoffKey(collateralId));
}

/** Records a payoff artifact for a collateral id; idempotent once posted. */
export function recordLienPayoff(
  applications: readonly string[],
  collateralId: string,
): string[] {
  if (hasLienPayoff(applications, collateralId)) return [...applications];
  return [...applications, lienPayoffKey(collateralId)];
}

/**
 * Resolves a collateral value against a real machine, structure, lot, tagged
 * livestock herd or an owned land parcel. Owned land is pledgeable so the
 * `sell_land` lien guard is reachable; a leased parcel cannot be pledged and
 * resolves to null. A herd is pledgeable only when it carries an
 * identification tag, matching the borrowing-base eligibility rule.
 */
export function resolveCollateralValueCents(
  state: FarmState,
  collateralId: string,
): number | null {
  if (collateralId.trim().length === 0) return null;
  const parcel = (state.land?.parcels ?? []).find(
    (candidate) => candidate.parcelId === collateralId,
  );
  if (parcel !== undefined) {
    if (parcel.tenure !== 'owned') return null;
    const equity = Math.max(
      0,
      (parcel.marketValueCents ?? 0) - (parcel.mortgageBalanceCents ?? 0),
    );
    return equity > 0 ? Math.round(equity) : null;
  }
  const herd = (state.livestock ?? []).find(
    (candidate) => candidate.id === collateralId,
  );
  if (herd !== undefined) {
    if ((herd.animalTag ?? '').trim().length === 0) return null;
    const value = Math.max(0, Math.round(herd.valueCents ?? 0));
    return value > 0 ? value : null;
  }
  const machine = (state.machinery?.machines ?? []).find(
    (candidate) =>
      candidate.machineId === collateralId ||
      candidate.equipmentId === collateralId,
  );
  const structure = (state.structures ?? []).find(
    (candidate) => candidate.id === collateralId,
  );
  const lot = state.inventory.find(
    (candidate) => candidate.id === collateralId,
  );
  if (lot === undefined) {
    const derived = machine?.resaleValueCents ?? structure?.resaleValueCents;
    return typeof derived === 'number' &&
      Number.isFinite(derived) &&
      derived > 0
      ? Math.round(derived)
      : null;
  }
  if (!(lot.quantity > 0) || !isStoredGrainLot(lot)) {
    return null;
  }
  if (!hasWarehouseReceipt(state.programsState?.applications ?? [], lot.id)) {
    return null;
  }
  // Collateral consumes the same zero-value fallback as every other outlet,
  // and a contaminated diesel lot pledges zero rather than its book value.
  const decision = collateralOutletLotDecision(lot, state);
  if (!decision.allowed) return null;
  const derived = decision.valueCents;
  return typeof derived === 'number' && Number.isFinite(derived) && derived > 0
    ? Math.round(derived)
    : null;
}

/** Prefix for term loans that finance an owned parcel. */
export const LAND_MORTGAGE_LOAN_PREFIX = 'land-mortgage-';

/**
 * Stable term-loan id for one parcel's mortgage. Purpose: ties the loan record
 * to its collateral so a sale can retire exactly that debt. Owner: lender
 * domain. Sync: refinancing appends a suffix to this id, so readers match the
 * prefix rather than the exact string.
 */
export function landMortgageLoanId(parcelId: string): string {
  return `${LAND_MORTGAGE_LOAN_PREFIX}${parcelId}`;
}

/** True when a term-loan id belongs to a parcel mortgage, including refinances. */
export function isLandMortgageLoanId(loanId: string): boolean {
  return loanId.startsWith(LAND_MORTGAGE_LOAN_PREFIX);
}

/** Term loans tied to one parcel's mortgage, including refinanced replacements. */
export function landMortgageLoans(
  state: FarmState,
  parcelId: string,
): readonly TermLoanState[] {
  const loanId = landMortgageLoanId(parcelId);
  return (state.finance.termLoans ?? []).filter(
    (loan) => loan.id === loanId || loan.id.startsWith(`${loanId}-`),
  );
}

/**
 * Re-derives each parcel's stored mortgage balance from its live land-mortgage
 * term loans. Land-mortgage interest capitalizes into the loan row every
 * Night, so the parcel field is only a projection; every code path that
 * mutates a land mortgage (accrual, repayment, maturity, refinance) must stamp
 * it, or NAV, the borrowing base and the sale payoff drift apart.
 */
export function syncLandMortgageBalances(state: FarmState): FarmState {
  const parcels = state.land?.parcels ?? [];
  if (parcels.length === 0) return state;
  let changed = false;
  const synced = parcels.map((parcel) => {
    const balance = landMortgageLoans(state, parcel.parcelId).reduce(
      (total, loan) => total + loan.balanceCents,
      0,
    );
    if ((parcel.mortgageBalanceCents ?? 0) === balance) return parcel;
    changed = true;
    return { ...parcel, mortgageBalanceCents: balance };
  });
  if (!changed) return state;
  return { ...state, land: { ...state.land, parcels: synced } };
}

/** Rebuilds collateral value keys from pledged assets that are still active. */
export function deriveCollateralFunds(
  state: FarmState,
): Readonly<Record<string, number>> {
  const funds: Record<string, number> = {
    ...(state.programsState?.funds ?? {}),
  };
  for (const key of Object.keys(funds)) {
    if (key.startsWith('collateral_value:')) delete funds[key];
  }
  const applications = state.programsState?.applications ?? [];
  for (const entry of applications) {
    if (!entry.startsWith(COLLATERAL_PLEDGE_PREFIX)) continue;
    const collateralId = entry.slice(COLLATERAL_PLEDGE_PREFIX.length);
    if (hasLienRelease(applications, collateralId)) continue;
    const value = resolveCollateralValueCents(state, collateralId);
    if (value !== null) funds[collateralValueKey(collateralId)] = value;
  }
  return funds;
}

/** Records lender consent to sell a pledged collateral id; requires a payoff. */
export function recordLienRelease(
  applications: readonly string[],
  collateralId: string,
  yearIndex: number,
  day?: number,
): string[] {
  if (collateralId.trim().length === 0) {
    throw new RangeError('collateral id must not be blank');
  }
  if (!isCollateralPledged(applications, collateralId)) {
    throw new RangeError(`collateral ${collateralId} carries no pledge`);
  }
  if (!hasLienPayoff(applications, collateralId)) {
    throw new RangeError(`payoff artifact required for ${collateralId}`);
  }
  // Releasing one lien clears only this crop year's collateral-sale marker;
  // a breach recorded for a prior year stays on the record.
  const currentYearMarker = covenantMarkerKey(
    COVENANT_COLLATERAL_SALE_MARKER,
    yearIndex,
  );
  const cleared = applications.filter(
    (entry) =>
      entry !== COVENANT_COLLATERAL_SALE_MARKER && entry !== currentYearMarker,
  );
  const released = hasLienRelease(applications, collateralId)
    ? cleared
    : [...cleared, `${LIEN_RELEASE_PREFIX}${collateralId}`];
  if (day === undefined) return released;
  // The release date is replaced rather than duplicated, so a re-pledge cycle
  // always reports its latest consent date.
  const releasedAtPrefix = `${LIEN_RELEASED_AT_PREFIX}${collateralId}:`;
  return [
    ...released.filter((entry) => !entry.startsWith(releasedAtPrefix)),
    `${releasedAtPrefix}${yearIndex}:${day}`,
  ];
}

/** Reports whether the lender has released its lien on a collateral id. */
export function hasLienRelease(
  applications: readonly string[],
  collateralId: string,
): boolean {
  return applications.includes(`${LIEN_RELEASE_PREFIX}${collateralId}`);
}

/** Published cure-by day for one crop year, or null when none is recorded. */
export function lenderCureByDay(
  applications: readonly string[],
  yearIndex: number,
): number | null {
  const prefix = `${LENDER_CURE_BY_PREFIX}${yearIndex}:`;
  let latest: number | null = null;
  for (const entry of applications) {
    if (!entry.startsWith(prefix)) continue;
    const marked = Number(entry.slice(prefix.length));
    if (Number.isSafeInteger(marked)) {
      latest = latest === null ? marked : Math.max(latest, marked);
    }
  }
  return latest;
}

/** Open covenant-breach markers for a crop year. */
export function openCovenantBreaches(
  applications: readonly string[],
  yearIndex?: number,
): string[] {
  return applications.filter(
    (entry) =>
      entry.startsWith(COVENANT_BREACH_PREFIX) &&
      (yearIndex === undefined ||
        entry.startsWith(`${COVENANT_BREACH_PREFIX}${yearIndex}:`)),
  );
}

// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools#sell_structure sale path]]
/**
 * Sale guard for grain/equipment/livestock sell tools: pledged collateral without a
 * recorded lien release is refused with SALE_REQUIRES_LIEN_RELEASE.
 */
export function lienSaleGuard(
  applications: readonly string[],
  collateralId: string,
): PledgedSaleCheck {
  return lienSaleDecision(applications, collateralId);
}

/**
 * One pledged-sale decision shared by the guard and the lot query. Purpose:
 * the block, its code and the next enabling tool are derived once, so no
 * outlet can disagree with the lot badge. Owner: lender domain.
 */
function lienSaleDecision(
  applications: readonly string[],
  collateralId: string,
): PledgedSaleCheck {
  const check = pledgedSaleAllowed(
    isCollateralPledged(applications, collateralId),
    hasLienRelease(applications, collateralId),
  );
  if (check.allowed) return check;
  return {
    ...check,
    enablingTool: hasLienPayoff(applications, collateralId)
      ? 'release_lien'
      : 'pay_off_lien',
  };
}

/** Bounded lien answer for one lot, shared by every consumed-lot sale path. */
export interface LienSaleStatus {
  readonly lotId: string;
  /**
   * Optional because the applications seam records the pledge marker only;
   * no holder identity is persisted to report honestly.
   */
  readonly lienHolder?: string;
  readonly pledged: boolean;
  readonly payoffReady: boolean;
  readonly releaseRequired: boolean;
  readonly saleBlocked: boolean;
  readonly code: 'OK' | 'SALE_REQUIRES_LIEN_RELEASE';
  readonly enablingTool?: 'pay_off_lien' | 'release_lien';
}

/**
 * One lien-aware sale gate for a consumed lot, shared by every outlet so the badge,
 * guard and refusal cannot disagree; an unpledged lot is never blocked.
 */
export function lienSaleStatusForLot(
  state: FarmState,
  lotId: string,
): LienSaleStatus {
  const applications = state.programsState?.applications ?? [];
  const pledged = isCollateralPledged(applications, lotId);
  const payoffReady = pledged && hasLienPayoff(applications, lotId);
  const releaseRequired = pledged && !hasLienRelease(applications, lotId);
  const check = lienSaleDecision(applications, lotId);
  const saleBlocked = !check.allowed;
  return {
    lotId,
    pledged,
    payoffReady,
    releaseRequired,
    saleBlocked,
    code: saleBlocked ? 'SALE_REQUIRES_LIEN_RELEASE' : 'OK',
    ...(check.enablingTool === undefined
      ? {}
      : { enablingTool: check.enablingTool }),
  };
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Once-only settlement keys]]
/**
 * Fish-lien sale guard: derives lien collateral from the lots actually sold
 * instead of a caller-supplied lot id. Every `fish` lot in inventory is
 * checked for a pledge without a release; the caller's lotId is ignored so a
 * pledged lot cannot be laundered through an unpledged id. The generic
 * `lienSaleGuard` above is unchanged for grain/equipment outlets.
 */
export function fishLienSaleGuard(
  applications: readonly string[],
  lots: readonly { readonly id: string; readonly productId: string }[],
): PledgedSaleCheck {
  for (const lot of lots) {
    if (lot.productId !== 'fish') continue;
    const check = lienSaleGuard(applications, lot.id);
    if (!check.allowed) return check;
  }
  return { allowed: true };
}

/** Result of a sale of pledged collateral. */
export interface PledgedSaleCheck {
  readonly allowed: boolean;
  readonly code?: 'SALE_REQUIRES_LIEN_RELEASE';
  readonly reason?: string;
  readonly enablingTool?: 'pay_off_lien' | 'release_lien';
}

/** Selling pledged equipment or grain without consent is a covenant breach. */
export function pledgedSaleAllowed(
  pledged: boolean,
  lenderConsent: boolean,
): PledgedSaleCheck {
  if (!pledged || lenderConsent) {
    return { allowed: true };
  }
  return {
    allowed: false,
    code: 'SALE_REQUIRES_LIEN_RELEASE',
    reason: 'lender is co-payee on pledged proceeds',
  };
}

/** Whether the operating line can roll forward at its due date. */
export interface RolloverDecision {
  readonly rollsForward: boolean;
  readonly reason?: string;
  readonly dueDay: number;
}

/**
 * At Day 275 the operating line is due. Rolling over requires a filed package
 * and a clean covenant record; otherwise the farm repays from grain sales or
 * moves to government credit.
 */
export function operatingLineRollover(input: {
  readonly day: number;
  readonly packageStatus: LenderPackageStatus;
  readonly openBreaches: number;
}): RolloverDecision {
  if (!Number.isSafeInteger(input.day)) {
    throw new RangeError('day must be a safe integer');
  }
  if (input.day < OPERATING_LINE_DUE_DAY) {
    return {
      rollsForward: false,
      reason: 'NOT_YET_DUE',
      dueDay: OPERATING_LINE_DUE_DAY,
    };
  }
  if (!input.packageStatus.complete) {
    return {
      rollsForward: false,
      reason: 'PACKAGE_INCOMPLETE',
      dueDay: OPERATING_LINE_DUE_DAY,
    };
  }
  if (input.openBreaches > 0) {
    return {
      rollsForward: false,
      reason: 'COVENANT_BREACH',
      dueDay: OPERATING_LINE_DUE_DAY,
    };
  }
  return { rollsForward: true, dueDay: OPERATING_LINE_DUE_DAY };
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

/** Capital ledger accounts whose year debits count toward the capex covenant. */
const CAPEX_LEDGER_ACCOUNTS: ReadonlySet<string> = new Set([
  'equipment',
  'structures',
  'land',
]);

/**
 * Capex debits posted this crop year in the capital accounts, independent of
 * which tool issued the purchase (LEND-16). Ticks are absolute, four per day.
 */
function ledgerCapexThisYearCents(state: FarmState): number {
  const yearStartTick = state.clock.yearIndex * 365 * 4;
  const yearEndTick = yearStartTick + 365 * 4;
  return state.ledger.postings.reduce((total, posting) => {
    if (posting.tick < yearStartTick || posting.tick >= yearEndTick)
      return total;
    return (
      total +
      posting.entries.reduce(
        (inner, entry) =>
          entry.direction === 'debit' &&
          CAPEX_LEDGER_ACCOUNTS.has(entry.accountId)
            ? inner + entry.amountCents
            : inner,
        0,
      )
    );
  }, 0);
}

/** Builds published covenant inputs from live farm state (documented proxies). */
export function covenantInputsFromState(
  state: FarmState,
  navCents: number,
  cropId?: string,
): CovenantInputs {
  const applications = state.programsState?.applications ?? [];
  const cashCents = state.finance.cashCents;
  const termLoanDebtCents = (state.finance.termLoans ?? []).reduce(
    (total, loan) => total + Math.max(0, loan.balanceCents),
    0,
  );
  const accruedInterestCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'accrued_interest'),
  );
  const totalDebtCents =
    state.finance.debtCents + termLoanDebtCents + accruedInterestCents;
  const currentAssetsCents =
    cashCents +
    accountBalanceCents(state.ledger, 'receivables') +
    accountBalanceCents(state.ledger, 'inventory') +
    accountBalanceCents(state.ledger, 'prepaid_expenses') +
    accountBalanceCents(state.ledger, 'prepaid_taxes') +
    // Futures/option margin is a recoverable asset, not a spent cost: posting
    // it must not shrink working capital and trigger a spurious covenant breach.
    accountBalanceCents(state.ledger, 'margin');
  const currentLiabilitiesCents =
    totalDebtCents +
    accountBalanceCents(state.ledger, 'accounts_payable') +
    accountBalanceCents(state.ledger, 'taxes_payable');
  return {
    // Working capital is current assets less current liabilities, not a
    // cash-only proxy, so receivables and inventory count and payables bite.
    workingCapitalCents: currentAssetsCents - currentLiabilitiesCents,
    debtCents: totalDebtCents,
    navCents,
    currentAssetsCents,
    currentLiabilitiesCents,
    capexCents: Math.max(
      state.programsState?.funds?.[COVENANT_CAPEX_FUNDS_KEY] ?? 0,
      ledgerCapexThisYearCents(state),
    ),
    newDebtWithoutConsent: hasCovenantMarker(
      applications,
      COVENANT_NEW_DEBT_MARKER,
      state.clock.yearIndex,
    ),
    // A lapsed, settled or wrong-crop policy cannot satisfy the covenant when
    // a sale names the crop it is supposed to insure.
    insuranceMaintained: cropPolicyActiveFor(state, cropId),
    collateralSoldWithoutConsent: hasCovenantMarker(
      applications,
      COVENANT_COLLATERAL_SALE_MARKER,
      state.clock.yearIndex,
    ),
  };
}

/** Published DSCR when the farm carries no scheduled debt service. */
export const DSCR_NO_DEBT_SERVICE = 100;

/**
 * Underwriting inputs the commercial lender screen prices. Debt is the whole
 * balance sheet — operating line, every term-loan balance and accrued
 * interest — and DSCR is cash over scheduled annual debt service (maturing
 * principal plus one year's interest), not cash over NAV.
 */
export function underwritingInputsFromState(
  state: FarmState,
  navCents: number,
): LenderUnderwritingInputs {
  const applications = state.programsState?.applications ?? [];
  const termLoans = state.finance.termLoans ?? [];
  const termLoanDebtCents = termLoans.reduce(
    (total, loan) => total + Math.max(0, loan.balanceCents),
    0,
  );
  const accruedInterestCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'accrued_interest'),
  );
  const totalDebtCents =
    Math.max(0, state.finance.debtCents) +
    termLoanDebtCents +
    accruedInterestCents;
  const currentAssetsCents =
    state.finance.cashCents +
    accountBalanceCents(state.ledger, 'receivables') +
    accountBalanceCents(state.ledger, 'inventory') +
    accountBalanceCents(state.ledger, 'prepaid_expenses') +
    accountBalanceCents(state.ledger, 'prepaid_taxes');
  const currentLiabilitiesCents =
    totalDebtCents +
    accountBalanceCents(state.ledger, 'accounts_payable') +
    accountBalanceCents(state.ledger, 'taxes_payable');
  const workingCapitalRatio =
    currentAssetsCents / Math.max(1, currentLiabilitiesCents);
  const debtToAsset = navCents > 0 ? totalDebtCents / navCents : 1;
  const rating = creditRatingFromApplications(applications);
  const lineRateBps = Math.round(
    (DEFAULT_PRIME_PCT + creditRateSpreadPct(rating === 'D' ? 'C' : rating)) *
      100,
  );
  const nowAbsolute = creditAbsoluteDay(state.clock.yearIndex, state.clock.day);
  let scheduledDebtServiceCents =
    Math.max(0, state.finance.debtCents) +
    Math.round((Math.max(0, state.finance.debtCents) * lineRateBps) / 10_000) +
    accruedInterestCents;
  for (const loan of termLoans) {
    const balanceCents = Math.max(0, loan.balanceCents);
    scheduledDebtServiceCents += Math.round(
      (balanceCents * loan.annualInterestBps) / 10_000,
    );
    const dueAbsolute = creditAbsoluteDay(loan.dueYearIndex, loan.dueDay);
    if (dueAbsolute - nowAbsolute <= 365) {
      scheduledDebtServiceCents += balanceCents;
    }
  }
  const dscr =
    scheduledDebtServiceCents > 0
      ? Math.max(0, state.finance.cashCents) / scheduledDebtServiceCents
      : DSCR_NO_DEBT_SERVICE;
  return { workingCapitalRatio, debtToAsset, dscr };
}

// @lat: [[finance-night#Night finance internals#Lending and covenants]]
/**
 * True when a pledged collateral id still exists on the farm as a lot, herd,
 * machine, structure or owned parcel.
 */
export function collateralStillOnFarm(
  state: FarmState,
  collateralId: string,
): boolean {
  return (
    state.inventory.some((lot) => lot.id === collateralId) ||
    (state.machinery?.machines ?? []).some(
      (machine) =>
        machine.machineId === collateralId ||
        machine.equipmentId === collateralId,
    ) ||
    (state.structures ?? []).some(
      (structure) => structure.id === collateralId,
    ) ||
    (state.land?.parcels ?? []).some(
      (parcel) => parcel.parcelId === collateralId,
    ) ||
    (state.livestock ?? []).some((herd) => herd.id === collateralId)
  );
}

/**
 * Backstop author for the `no_collateral_sale_without_consent` covenant: a
 * pledged asset that left the farm without a recorded lien release was sold
 * or destroyed without lender consent. Purpose: the covenant can only breach
 * when a live state writer records the marker. Owner: lender domain. Sync: the
 * marker is cleared by `recordLienRelease` and by a clean covenant year.
 */
export function flagCollateralSalesWithoutConsent(state: FarmState): FarmState {
  const applications = state.programsState?.applications ?? [];
  if (
    hasCovenantMarker(
      applications,
      COVENANT_COLLATERAL_SALE_MARKER,
      state.clock.yearIndex,
    )
  ) {
    return state;
  }
  const soldWithoutConsent = applications
    .filter((entry) => entry.startsWith(COLLATERAL_PLEDGE_PREFIX))
    .map((entry) => entry.slice(COLLATERAL_PLEDGE_PREFIX.length))
    .some(
      (collateralId) =>
        !hasLienRelease(applications, collateralId) &&
        !collateralStillOnFarm(state, collateralId),
    );
  if (!soldWithoutConsent) return state;
  return withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER);
}

/** One breach notice per crop year listing the newly recorded covenants. */
function breachNoticeFor(
  clock: SimClock,
  covenants: readonly string[],
): NoticeState[] {
  if (covenants.length === 0) return [];
  const names = covenants.join(', ');
  return [
    {
      id: `NOTICE-COVENANT-BREACH-${clock.yearIndex}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'COVENANT_BREACH',
      message: `Covenant breach recorded: ${names}`,
      enablingTool: 'get_lender_status',
    },
  ];
}

/** Appends the breach notice for breach markers that were not already recorded. */
function recordCovenantBreachNotice(
  state: FarmState,
  clock: SimClock,
  priorApplications: readonly string[],
  breachMarkers: readonly string[],
): FarmState {
  const fresh = breachMarkers
    .filter((entry) => !priorApplications.includes(entry))
    .map((entry) => entry.split(':').slice(2).join(':'));
  const notices = breachNoticeFor(clock, fresh);
  if (notices.length === 0) return state;
  return { ...state, notices: [...state.notices, ...notices] };
}

// @lat: [[finance-night#Night finance internals#Lending and covenants]]
/**
 * Covenant Night check from COVENANT_CHECK_DAY onward: prices breaches and posts
 * waiver fees, allows cure within the window, then defaults. Skipping filing never
 * skips the check.
 */
export function checkLenderCovenants(
  state: FarmState,
  clock: SimClock,
  navCents: number,
): FarmState {
  // A pledged asset that vanished without a recorded release is a collateral
  // sale made without consent; flag it before pricing this check.
  const flagged = flagCollateralSalesWithoutConsent(state);
  if (flagged !== state) return checkLenderCovenants(flagged, clock, navCents);
  if (clock.day < COVENANT_CHECK_DAY) {
    // The day-275 rollover reads this year's breach markers, so evaluate and
    // record them at rollover time even though pricing waits for day 306.
    if (clock.day !== OPERATING_LINE_DUE_DAY) return state;
    const applications = state.programsState?.applications ?? [];
    const yearPrefix = `${COVENANT_BREACH_PREFIX}${clock.yearIndex}:`;
    const kept = applications.filter((entry) => !entry.startsWith(yearPrefix));
    const breaches = covenantResults(covenantInputsFromState(state, navCents))
      .filter((result) => result.breached)
      .map(
        (result) =>
          `${COVENANT_BREACH_PREFIX}${clock.yearIndex}:${result.covenant}`,
      );
    if (breaches.length === 0 && kept.length === applications.length) {
      return state;
    }
    const recorded = withApplications(state, [...kept, ...breaches]);
    return recordCovenantBreachNotice(recorded, clock, applications, breaches);
  }
  const applications = state.programsState?.applications ?? [];
  const results = covenantResults(covenantInputsFromState(state, navCents));
  const breaches = results.filter((result) => result.breached);
  const yearBreaches = breaches.map(
    (result) =>
      `${COVENANT_BREACH_PREFIX}${clock.yearIndex}:${result.covenant}`,
  );
  const kept = applications.filter(
    (entry) => !entry.startsWith(COVENANT_BREACH_PREFIX),
  );
  if (breaches.length === 0) {
    let cured = withApplications(
      withoutCovenantMarker(
        withoutCovenantMarker(state, COVENANT_NEW_DEBT_MARKER),
        COVENANT_COLLATERAL_SALE_MARKER,
      ),
      kept.filter(
        (entry) => entry !== `${COVENANT_DEFAULT_PREFIX}${clock.yearIndex}`,
      ),
    );
    // A clean covenant year with the line repaid earns a one-step rating
    // recovery (LEND-18), once per crop year.
    const rating = creditRatingFromApplications(applications);
    const recoveryKey = `credit_rating_recovery:${clock.yearIndex}`;
    if (
      clock.day === COVENANT_CHECK_DAY &&
      state.finance.debtCents === 0 &&
      !applications.includes(recoveryKey) &&
      (rating === 'C' || rating === 'D')
    ) {
      const recovered = applyCreditRatingEvent(cured, 'profitable_season');
      cured = withApplications(recovered, [
        ...(recovered.programsState?.applications ?? []),
        recoveryKey,
      ]);
    }
    const funds = state.programsState?.funds ?? {};
    if ((funds['lender_spread_step_up_pts'] ?? 0) === 0) return cured;
    return {
      ...cured,
      programsState: {
        applications: cured.programsState?.applications ?? [],
        funds: { ...funds, lender_spread_step_up_pts: 0 },
      },
    };
  }
  const yearWaiverKey = `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}`;
  const hasYearWaiver = applications.includes(yearWaiverKey);
  const unpriced = breaches.filter(
    (result) =>
      !applications.includes(
        `${COVENANT_BREACH_PREFIX}${clock.yearIndex}:${result.covenant}`,
      ) &&
      !applications.includes(
        `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}:${result.covenant}`,
      ),
  );
  const chargeBreaches = hasYearWaiver ? unpriced : breaches;
  let next =
    kept.length === applications.length ? state : withApplications(state, kept);
  if (chargeBreaches.length > 0) {
    const remedy = covenantRemedy(chargeBreaches.length);
    // The breach input condition (e.g. the no-new-debt marker) is NOT cleared
    // on waiver: a written waiver only prices the breach once. Deleting the
    // input marker would make the next Night report zero breaches and reset
    // the step-up, excusing the violation before the cure window can default.
    // A genuinely cured year still clears it in the zero-breach branch below.
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Covenant waiver request (${clock.yearIndex})`,
      [
        {
          accountId: 'professional_fees',
          direction: 'debit',
          amountCents: remedy.waiverFeeCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: remedy.waiverFeeCents,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      programsState: {
        applications: [
          ...(next.programsState?.applications ?? []),
          ...(hasYearWaiver ? [] : [yearWaiverKey]),
          ...chargeBreaches.map(
            (result) =>
              `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}:${result.covenant}`,
          ),
          `${LENDER_CURE_BY_PREFIX}${clock.yearIndex}:${remedy.cureByDay}`,
          ...yearBreaches,
        ],
        funds: {
          ...(next.programsState?.funds ?? {}),
          lender_spread_step_up_pts:
            (next.programsState?.funds?.['lender_spread_step_up_pts'] ?? 0) +
            remedy.rateStepUpPts,
        },
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COVENANT-WAIVER-${clock.yearIndex}-${chargeBreaches[0]?.covenant ?? 'none'}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COVENANT_WAIVER',
          message: `Covenant breach waived for a ${remedy.waiverFeeCents}c fee; cure by day ${remedy.cureByDay}`,
        },
        ...breachNoticeFor(
          clock,
          unpriced.map((result) => result.covenant),
        ),
      ],
    };
    return next;
  }
  const defaultKey = `${COVENANT_DEFAULT_PREFIX}${clock.yearIndex}`;
  const curePrefix = `${LENDER_CURE_BY_PREFIX}${clock.yearIndex}:`;
  const cureByDay = applications
    .filter((entry) => entry.startsWith(curePrefix))
    .reduce((latest, entry) => {
      const marked = Number(entry.slice(curePrefix.length));
      return Number.isSafeInteger(marked) ? Math.max(latest, marked) : latest;
    }, COVENANT_CHECK_DAY + CURE_WINDOW_DAYS);
  if (clock.day > cureByDay) {
    // An uncured covenant default freezes the line at current debt so the farm
    // repays from sales; the year-scoped default marker is what the draw gate
    // reads, so borrowing cannot continue past the default.
    const frozen: FarmState = {
      ...next,
      finance: {
        ...next.finance,
        operatingLineCents: Math.min(
          next.finance.operatingLineCents,
          next.finance.debtCents,
        ),
      },
    };
    if ((next.programsState?.applications ?? []).includes(defaultKey)) {
      return frozen;
    }
    // A covenant default is not a term-loan default: recording a loan id here
    // would quarantine an unrelated loan from interest and servicing forever.
    const remembered = recordLoanDefaultConsequences(
      frozen,
      frozen.finance.debtCents,
    );
    return {
      ...withApplications(remembered, [
        ...(remembered.programsState?.applications ?? []),
        defaultKey,
        ...yearBreaches,
      ]),
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COVENANT-DEFAULT-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COVENANT_DEFAULT',
          message: `Uncured covenant breach past day ${cureByDay}; line in default`,
        },
      ],
    };
  }
  return withApplications(next, [
    ...(next.programsState?.applications ?? []),
    ...yearBreaches,
  ]);
}

/**
 * Day-275 rollover: packages the current year's filed-docs status with that
 * year's open breaches; when the line does not roll forward it freezes at
 * current debt so the farm repays from sales. An unfiled package is treated as
 * incomplete instead of skipping rollover entirely.
 */
export function rolloverOperatingLine(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.day !== OPERATING_LINE_DUE_DAY) return state;
  const applications = state.programsState?.applications ?? [];
  // A farm that never engaged the lender (no debt, no pending disbursement,
  // no filed package) is not subject to the rollover: freezing its opening
  // line to zero would silently deny credit it never applied for.
  const hasLenderExposure =
    state.finance.debtCents > 0 ||
    (state.finance.termLoans ?? []).some((loan) => loan.balanceCents > 0) ||
    state.scheduled.some(
      (item) =>
        item.kind === CREDIT_DISBURSEMENT_KIND && (item.amountCents ?? 0) > 0,
    ) ||
    applications.some((entry) => entry.startsWith(LENDER_FILED_DOC_PREFIX));
  if (!hasLenderExposure) return state;
  const filed = lenderFiledDocuments(applications, clock.yearIndex);
  // A package only supports the rollover when it was actually filed inside an
  // open review window; documents filed cold on day 100 do not count (LEND-08).
  const filedDay =
    state.programsState?.funds?.[`lender_filed_day:${clock.yearIndex}`];
  const filedInWindow =
    typeof filedDay === 'number' &&
    Number.isSafeInteger(filedDay) &&
    lenderReviewWindowOpen(filedDay);
  const packageStatus = lenderPackageStatus(filed);
  const decision = operatingLineRollover({
    day: clock.day,
    packageStatus: filedInWindow
      ? packageStatus
      : { complete: false, missing: packageStatus.missing },
    openBreaches: openCovenantBreaches(applications, clock.yearIndex).length,
  });
  if (decision.rollsForward) {
    // A freeze is a one-year consequence, not a permanent cap: a later clean
    // rollover restores the line recorded when it was frozen. A D-rated farm
    // cannot restore a pre-freeze line: the rating gate keeps the line frozen
    // until the rating recovers.
    const funds = state.programsState?.funds ?? {};
    const restoreBlocked = creditRatingFromApplications(applications) === 'D';
    const restored = restoreBlocked
      ? 0
      : Object.entries(funds)
          .filter(([key]) => key.startsWith('operating_line_pre_freeze:'))
          .reduce((max, [, value]) => Math.max(max, value), 0);
    if (restored <= state.finance.operatingLineCents) return state;
    return {
      ...state,
      finance: { ...state.finance, operatingLineCents: restored },
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: Object.fromEntries(
          Object.entries(funds).filter(
            ([key]) => !key.startsWith('operating_line_pre_freeze:'),
          ),
        ),
      },
      notices: [
        ...state.notices,
        {
          id: `NOTICE-LINE-RESTORED-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'OPERATING_LINE_RESTORED',
          message: `Operating line rolled forward and restored to ${restored}c`,
        },
      ],
    };
  }
  const frozen = Math.min(
    state.finance.operatingLineCents,
    state.finance.debtCents,
  );
  return {
    ...state,
    finance: { ...state.finance, operatingLineCents: frozen },
    programsState: {
      applications: [...applications, `line_frozen:${clock.yearIndex}`],
      funds: {
        ...(state.programsState?.funds ?? {}),
        [`operating_line_pre_freeze:${clock.yearIndex}`]:
          state.finance.operatingLineCents,
      },
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-LINE-FROZEN-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'OPERATING_LINE_FROZEN',
        message: `Operating line did not roll (${decision.reason}); frozen at ${frozen}c — repay from sales`,
      },
    ],
  };
}

/** Lender counterparty band derived from covenants, package and rating. */
export type LenderStandingBand = 'STRONG' | 'STABLE' | 'WATCH' | 'RESTRICTED';

/** Derives the counterparty band for get_lender_status. */
export function lenderStandingBand(input: {
  readonly openBreaches: number;
  readonly packageComplete: boolean;
  readonly rating: 'A' | 'B' | 'C' | 'D';
}): LenderStandingBand {
  if (!Number.isSafeInteger(input.openBreaches) || input.openBreaches < 0) {
    throw new RangeError('open breaches must be a non-negative safe integer');
  }
  if (input.openBreaches > 0) return 'RESTRICTED';
  // A D rating is a restriction on its own: the band cannot hide behind a
  // complete package (LEND-11).
  if (input.rating === 'D') return 'RESTRICTED';
  if (!input.packageComplete) return 'WATCH';
  if (input.rating === 'A' || input.rating === 'B') return 'STRONG';
  return 'STABLE';
}

/** Provisional guarantee fee in bps of the guaranteed portion. */
export const GUARANTEE_FEE_BPS = 150;

/** Provisional rate discount in bps at full guarantee coverage. */
export const GUARANTEE_RATE_DISCOUNT_BPS = 200;

/** Structured guarantee/co-signer pricing input. */
export interface GuaranteePricingInput {
  readonly amountCents: number;
  readonly guaranteePct: number;
  readonly baseRateBps: number;
}

/** Structured guarantee/co-signer pricing result. */
export interface GuaranteePricing {
  readonly guaranteedCents: number;
  readonly feeCents: number;
  readonly effectiveRateBps: number;
}

/**
 * Prices a guaranteed (or co-signed) loan portion: the lender charges a
 * provisional fee on the covered share and discounts the rate in proportion
 * to coverage. Both numbers are provisional until the Lane-A rate review.
 */
export function guaranteePricingCents(
  input: GuaranteePricingInput,
): GuaranteePricing {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents < 0) {
    throw new RangeError('guaranteed amount must be non-negative whole cents');
  }
  if (
    !Number.isFinite(input.guaranteePct) ||
    input.guaranteePct <= 0 ||
    input.guaranteePct > 1
  ) {
    throw new RangeError('guarantee share must be in (0, 1]');
  }
  if (!Number.isFinite(input.baseRateBps) || input.baseRateBps < 0) {
    throw new RangeError('base rate must be finite and non-negative');
  }
  const guaranteedCents = Math.round(input.amountCents * input.guaranteePct);
  return {
    guaranteedCents,
    feeCents: Math.round((guaranteedCents * GUARANTEE_FEE_BPS) / 10000),
    effectiveRateBps: Math.max(
      0,
      Math.round(
        input.baseRateBps - GUARANTEE_RATE_DISCOUNT_BPS * input.guaranteePct,
      ),
    ),
  };
}

/** Provisional flat fee posted on a returned payment. */
export const RETURNED_PAYMENT_FEE_CENTS = 3_500;

/** Published fee charged to reinstate a supplier after a returned payment. */
export const SUPPLIER_REINSTATEMENT_FEE_CENTS = 3_500;

/** Prefix marking a paid supplier reinstatement that authorizes hold clearing. */
export const SUPPLIER_REINSTATEMENT_PREFIX = 'supplier_payment_reinstated:';

/** Builds the reinstatement marker key for a supplier (or the all-holds key). */
export function supplierReinstatementKey(supplierId?: string): string {
  return `${SUPPLIER_REINSTATEMENT_PREFIX}${supplierId ?? 'all'}`;
}

/** True when a paid reinstatement authorizes clearing this supplier's hold. */
export function hasSupplierReinstatement(
  applications: readonly string[],
  supplierId?: string,
): boolean {
  return applications.includes(supplierReinstatementKey(supplierId));
}

/** Records a reinstatement marker; idempotent once the fee has been posted. */
export function recordSupplierReinstatement(
  applications: readonly string[],
  supplierId?: string,
): string[] {
  const key = supplierReinstatementKey(supplierId);
  return applications.includes(key)
    ? [...applications]
    : [...applications, key];
}

/** Structured lender readout extras for get_lender_status. */
export interface LenderReadoutExtras {
  readonly standingBand: LenderStandingBand;
  readonly rating: 'A' | 'B' | 'C' | 'D';
  readonly guarantee?: GuaranteePricing;
}

/**
 * Derives the standing band and optional guarantee pricing for the lender
 * status readout. Unknown ratings fall back to B; invalid guarantee inputs
 * throw for the caller to map to VALIDATION_ERROR.
 */
export function lenderReadoutExtras(input: {
  readonly openBreaches: number;
  readonly packageComplete: boolean;
  readonly rating: string;
  readonly guaranteePct?: number;
  readonly guaranteedAmountCents?: number;
  readonly baseRateBps?: number;
}): LenderReadoutExtras {
  const rating =
    input.rating === 'A' ||
    input.rating === 'B' ||
    input.rating === 'C' ||
    input.rating === 'D'
      ? input.rating
      : 'B';
  const extras: {
    standingBand: LenderStandingBand;
    rating: 'A' | 'B' | 'C' | 'D';
    guarantee?: GuaranteePricing;
  } = {
    standingBand: lenderStandingBand({
      openBreaches: input.openBreaches,
      packageComplete: input.packageComplete,
      rating,
    }),
    rating,
  };
  const guaranteePct = input.guaranteePct ?? 0;
  if (guaranteePct > 0) {
    extras.guarantee = guaranteePricingCents({
      amountCents: Math.round(input.guaranteedAmountCents ?? 0),
      guaranteePct,
      baseRateBps: Math.round(input.baseRateBps ?? 0),
    });
  }
  return extras;
}
