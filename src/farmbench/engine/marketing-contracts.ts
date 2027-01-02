/** Creates and settles crop marketing contracts with delivery and quality terms. */

/** Calibrated HTA roll fee band midpoint, offered when the caller omits a fee. */
export const DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu();

import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../core/calendar.ts';
import { errorMessage, ToolInputError } from '../core/errors.ts';
import { toScaledInteger } from '../core/units.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
  standingKeyForBuyer,
} from './buyer-standing.ts';
import {
  basisLockFeeCentsPerBu,
  deferredPayStorageFeeCents,
  deferredPayStorageFeeCentsPerBuPerMonth,
  FORWARD_TERM_BANDS,
  htaLockFeeCentsPerBu,
  htaRollFeeCentsPerBu,
  htaShortfallCancellationFeeCentsPerBu,
  minimumPricePremiumCentsPerBu,
  minimumPriceServiceFeeCentsPerBu,
} from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import {
  CLEAR_CONTRACT_REVIEW_FEE_MULTIPLIER,
  CLEAR_CONTRACT_REVIEW_PREMIUM_BPS,
  contractReviewActive,
  contractReviewBlock,
} from './consultation.ts';
import { byproductSaleGate } from './diversified-enterprises.ts';
import { elevatorDryingFeeCents, elevatorScaleShrink } from './elevator.ts';
import { lotConsumptionBlock, residueTestRequired } from './food-safety.ts';
import { WET_BALING_SEVERE_MOISTURE_PCT } from './forage-constants.ts';
import { accountBalanceCents, payOrAccrue, postLedgerEntry } from './ledger.ts';
import { lienSaleGuard } from './lender.ts';
import { adviceHtaDecision } from './market-advice.ts';
import {
  cropShareReservedQuantity,
  haulReservedQuantity,
  lotQualityPricingInputs,
  settledLotPriceCents,
} from './market-sale-paths.ts';
import {
  type ContractDeliverySlot,
  contractPricingType,
  createMarketState,
  type ForwardMarketingContract,
  type ForwardMarketingContractType,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from './markets.ts';
import { forceMajeureEligible } from './programs.ts';
import { adjustReputation, recordDefaultReputation } from './reputation.ts';
import type { FarmState, NoticeState } from './state/types.ts';

/** One published contract pricing variant and its fee line. */
export interface ContractFeeBandLine {
  readonly kind: string;
  readonly label: string;
  readonly centsPerBu: number;
  /** Per-bushel-per-month fee for time-based bands (deferred-pay storage). */
  readonly centsPerBuPerMonth?: number;
  /** Cap published for a fee charged as basis points of contract notional. */
  readonly capBps?: number;
}

/** Effective minimum-price signing fee in cents per bushel (band capped by notional). */
export function effectiveMinimumPriceFeeCentsPerBu(
  priceCentsPerUnit: number,
): number {
  const band =
    minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu();
  if (!Number.isFinite(priceCentsPerUnit) || priceCentsPerUnit <= 0) {
    return band;
  }
  return Math.min(band, (priceCentsPerUnit * MIN_PRICE_FEE_BPS) / 10_000);
}

/** Published fee-band menu for marketing-contract reads. */
export function contractFeeBandMenu(): readonly ContractFeeBandLine[] {
  return [
    {
      kind: 'hta_lock',
      label: 'HTA lock fee',
      centsPerBu: htaLockFeeCentsPerBu(),
    },
    {
      kind: 'hta_roll',
      label: 'HTA roll fee',
      centsPerBu: htaRollFeeCentsPerBu(),
    },
    {
      kind: 'hta_shortfall',
      label: 'HTA shortfall cancellation fee',
      centsPerBu: htaShortfallCancellationFeeCentsPerBu(),
    },
    {
      kind: 'basis_lock',
      label: 'Basis lock fee',
      centsPerBu: basisLockFeeCentsPerBu(),
    },
    {
      kind: 'minimum_price_premium',
      label: 'Minimum-price premium',
      centsPerBu: minimumPricePremiumCentsPerBu(),
      capBps: MIN_PRICE_FEE_BPS,
    },
    {
      kind: 'minimum_price_service',
      label: 'Minimum-price service fee',
      centsPerBu: minimumPriceServiceFeeCentsPerBu(),
      capBps: MIN_PRICE_FEE_BPS,
    },
    {
      kind: 'deferred_pay_storage',
      label: 'Deferred-pay storage fee (per bushel per month)',
      centsPerBu: deferredPayStorageFeeCentsPerBuPerMonth(),
      centsPerBuPerMonth: deferredPayStorageFeeCentsPerBuPerMonth(),
    },
  ];
}

/** Observable settlement lines for one forward contract. */
export interface ForwardSettlementReceipt {
  readonly contractId: string;
  readonly grossBu: number;
  readonly deliveredBu: number;
  readonly moistureRejectedBu: number;
  readonly shrinkBu: number;
  readonly grossCents: number;
  readonly dryingFeeCents: number;
  readonly penaltyCents: number;
  readonly netCents: number;
  /** Signing-time fees charged for this contract (basis/HTA/min-price/storage). */
  readonly feeCents: number;
  /** Buyer standing multiplier applied to the delivery-day reference price. */
  readonly standingMultiplier: number;
  /** Standing-adjusted per-unit reference price before grade adjustment. */
  readonly standingAdjustedPriceCents: number;
  /** Delivery-day spot component of the shortfall buyback. */
  readonly shortfallBuybackSpotCents: number;
  /** Per-unit adder on top of spot used to price the shortfall buyback. */
  readonly shortfallAdderCentsPerUnit: number;
  readonly feeBands: readonly ContractFeeBandLine[];
}

/**
 * Priced reconciliation for a force-majeure-relieved contract. Relief waives
 * the buyback penalty but still books the published shortfall-cancellation fee
 * band, so the claim is never silently free.
 */
export function forceMajeureReconciliationCents(quantityBu: number): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('relieved quantity must be finite and non-negative');
  }
  return Math.round(quantityBu * htaShortfallCancellationFeeCentsPerBu());
}

/** Builds a priced, audit-ready receipt from settled forward-contract lines. */
export function forwardSettlementReceipt(input: {
  readonly contractId: string;
  readonly grossBu: number;
  readonly deliveredBu: number;
  readonly moistureRejectedBu: number;
  readonly shrinkBu: number;
  readonly grossCents: number;
  readonly dryingFeeCents: number;
  readonly penaltyCents: number;
  readonly netCents: number;
  readonly feeCents?: number;
  readonly standingMultiplier?: number;
  readonly standingAdjustedPriceCents?: number;
  readonly shortfallBuybackSpotCents?: number;
  readonly shortfallAdderCentsPerUnit?: number;
}): ForwardSettlementReceipt {
  return {
    ...input,
    feeCents: input.feeCents ?? 0,
    standingMultiplier: input.standingMultiplier ?? 1,
    standingAdjustedPriceCents: input.standingAdjustedPriceCents ?? 0,
    shortfallBuybackSpotCents: input.shortfallBuybackSpotCents ?? 0,
    shortfallAdderCentsPerUnit: input.shortfallAdderCentsPerUnit ?? 0,
    feeBands: contractFeeBandMenu(),
  };
}

// @lat: [[marketing-channels#Marketing channels#Forward contracts and collections]]
/** Shared forward premium bps constant used across marketing contracts calculations. */
export const FORWARD_PREMIUM_BPS = 450;
/** Shared forward shortfall penalty cents per unit constant used across marketing contracts calculations. */
export const FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15;

/** Fee for a minimum-price contract floor, in basis points of notional. Provisional. */
export const MIN_PRICE_FEE_BPS = 150;

/**
 * Published maximum deferral between delivery and a deferred-pay due date.
 * A deferred payment may roll into the next crop year (the Jan-1 rule then
 * zeroes the storage fee), but an agent cannot silently push settlement a
 * full year out: the delivery-to-payment lag is bounded here.
 */
export const MAX_DEFERRED_PAYMENT_DAYS = 180;

/**
 * Share of a deferred-pay receivable lost when the buyer defaults instead of
 * the seller. The haircut mirrors the seller-default path (standing hit,
 * blacklist, appeal through appeal_contract_default); the farm is paid the
 * remainder and the receivable is closed.
 */
export const BUYER_DEFAULT_HAIRCUT_PCT = 0.5;

/**
 * Delivery-standing floor below which a buyer is treated as insolvent on a
 * deferred-pay due date. Neutral standing is 70, so a buyer with no recorded
 * misses performs; persistent delivery-window misses lower standing and
 * eventually trigger a real buyer default through the public surface.
 */
export const BUYER_DEFAULT_SOLVENCY_STANDING = 40;

/**
 * State-derived buyer solvency check for deferred-pay settlement. Only an
 * explicitly recorded delivery standing can fail; an absent record reads as a
 * performing buyer (neutral 70), so routine settlements pay in full.
 */
function buyerSolvencyFailed(state: FarmState, buyer: string): boolean {
  const deliveryStanding = getBuyerStanding(state, buyer).deliveryStanding;
  return (
    deliveryStanding !== null &&
    deliveryStanding < BUYER_DEFAULT_SOLVENCY_STANDING
  );
}

/** Applications key marking a buyer default on one deferred-pay contract. */
export function buyerDefaultKey(contractId: string): string {
  return `buyer_default:${contractId}`;
}

/**
 * Applications key marking a farm-side (seller) shortfall. Kept distinct from
 * `buyer_default:` so a short delivery can never haircut the farm's own
 * deferred-pay receivable as if the buyer had failed to pay.
 */
export function sellerShortfallKey(contractId: string): string {
  return `seller_shortfall:${contractId}`;
}

/** Days after a buyer default before the farm's collection attempt lands. */
export const BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30;

/**
 * Share of the haircut that a delayed collection attempt recovers. The
 * published default is a permanent 50% loss; any recovery would have to be
 * recalibrated together with BUYER_DEFAULT_HAIRCUT_PCT.
 */
export const BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0;

/**
 * Fallback reputation points restored when a contract-default appeal is
 * granted on a legacy record that predates `defaultPenaltyPoints`. New
 * defaults record the exact priced hit (`25`, or `30` above 100,000c), which
 * is restored instead, so an appeal never lifts a buyer above its pre-default
 * score.
 */
export const APPEAL_REPUTATION_RESTORATION_POINTS = 25;

/**
 * An appeal needs a stated evidence argument corroborated by the buyer's own
 * recorded `buyer_default:<contractId>` marker on one of that buyer's
 * contracts. Unrelated safety-inspection or force-majeure records cannot
 * corroborate another party's contract default.
 */
export function appealEvidenceSatisfied(
  state: FarmState,
  evidence: string,
  options: { readonly buyer?: string } = {},
): boolean {
  if (typeof evidence !== 'string' || evidence.trim().length === 0) {
    return false;
  }
  const applications = state.programsState?.applications ?? [];
  const buyerContractIds =
    options.buyer === undefined
      ? undefined
      : new Set(
          (state.market?.contracts ?? [])
            .filter((contract) => contract.buyer === options.buyer)
            .map((contract) => contract.id),
        );
  const markerOnBuyerContract = (entry: string, prefix: string): boolean =>
    entry.startsWith(prefix) &&
    (buyerContractIds === undefined ||
      buyerContractIds.has(entry.slice(prefix.length)));
  const buyerDefaultMarker = applications.some((entry) =>
    markerOnBuyerContract(entry, 'buyer_default:'),
  );
  // The farm's own shortfall marker cannot corroborate its appeal: an older
  // seller-shortfall path wrote buyer-default markers on the seller's account.
  const selfAuthoredShortfall = applications.some((entry) =>
    markerOnBuyerContract(entry, 'seller_shortfall:'),
  );
  return buyerDefaultMarker && !selfAuthoredShortfall;
}

/** Contract ids carrying a persisted `buyer_default:` marker. */
export function buyerDefaultContractIds(state: FarmState): string[] {
  return (state.programsState?.applications ?? [])
    .filter((entry) => entry.startsWith('buyer_default:'))
    .map((entry) => entry.slice('buyer_default:'.length));
}

/** Whether any buyer-default marker backs an appeal right now. */
export function appealEvidenceReady(state: FarmState): boolean {
  return buyerDefaultContractIds(state).length > 0;
}

/**
 * Restores the exact reputation hit recorded on a default and clears one
 * default counter, so a granted appeal reconciles standing and reputation
 * without lifting the counterparty above its pre-default score.
 */
export function restoreDefaultReputation(
  state: FarmState,
  counterpartyId: string,
  clock = state.clock,
): FarmState {
  const standingKey = standingKeyForBuyer(state, counterpartyId);
  // Restore only a default that was actually recorded: an appeal must not
  // raise reputation for a counterparty with no default on its record.
  const record = state.reputation?.counterparties[standingKey];
  if (record === undefined || record.defaults <= 0) return state;
  const restorePoints =
    record.defaultPenaltyPoints ?? APPEAL_REPUTATION_RESTORATION_POINTS;
  if (restorePoints <= 0) return state;
  const restored = adjustReputation(
    state,
    standingKey,
    restorePoints,
    'contract appeal granted',
    clock,
  );
  const restoredRecord = restored.reputation?.counterparties[standingKey];
  if (restoredRecord === undefined) return restored;
  const remainingPenalty = Math.max(
    0,
    (restoredRecord.defaultPenaltyPoints ?? restorePoints) - restorePoints,
  );
  return {
    ...restored,
    reputation: {
      counterparties: {
        ...(restored.reputation?.counterparties ?? {}),
        [standingKey]: {
          ...restoredRecord,
          defaults: restoredRecord.defaults - 1,
          defaultPenaltyPoints: remainingPenalty,
        },
      },
    },
  };
}

/** Filed force-majeure evidence, written only from validated tick evidence. */
export interface ForceMajeureFilingInput {
  readonly evidence: string;
  readonly zeroTrafficabilityTicks: number;
  readonly windowTicks: number;
  /** Optional contract the filing is scoped to. */
  readonly contractId?: string;
}

/**
 * Published minimum force-majeure window: a filing needs zero-trafficability
 * evidence spanning a real multi-day window, not a single field's 4 ticks.
 */
export const FORCE_MAJEURE_WINDOW_DAYS = 2;
export const FORCE_MAJEURE_WINDOW_TICKS =
  FORCE_MAJEURE_WINDOW_DAYS * PHASES_PER_DAY;

/** Converts an absolute run-day ordinal back into year/day calendar parts. */
function calendarPartsForOrdinal(ordinal: number): {
  readonly yearIndex: number;
  readonly day: number;
} {
  const yearIndex = Math.floor(ordinal / DAYS_PER_CROP_YEAR);
  return {
    yearIndex,
    day: ordinal - yearIndex * DAYS_PER_CROP_YEAR + 1,
  };
}

/** Whether a filed force-majeure record is still inside its valid window. */
export function forceMajeureRecordExpired(
  record: NonNullable<FarmState['forceMajeure']>,
  clock: SimClock,
): boolean {
  if (
    record.expiresYearIndex === undefined ||
    record.expiresDay === undefined
  ) {
    return false;
  }
  return (
    absoluteRunDay(clock.yearIndex, clock.day) >
    absoluteRunDay(record.expiresYearIndex, record.expiresDay)
  );
}

/** Whether a filed force-majeure record is active for the current clock. */
export function forceMajeureRecordActive(state: FarmState): boolean {
  const record = state.forceMajeure;
  return (
    record !== undefined &&
    record.filed === true &&
    !forceMajeureRecordExpired(record, state.clock)
  );
}

/**
 * Whether a filed force-majeure record covers a contract: it must be active,
 * match a contract-scoped filing, and (when a window was recorded) have the
 * target contract's delivery day inside that window.
 */
export function forceMajeureScopeEligible(
  state: FarmState,
  contract: ForwardMarketingContract,
): { readonly eligible: boolean; readonly reason?: string } {
  const record = state.forceMajeure;
  if (record === undefined || record.filed !== true) {
    return { eligible: false, reason: 'no force-majeure filing on record' };
  }
  if (forceMajeureRecordExpired(record, state.clock)) {
    return { eligible: false, reason: 'force-majeure filing expired' };
  }
  if (record.contractId !== undefined && record.contractId !== contract.id) {
    return {
      eligible: false,
      reason: 'force-majeure filing is scoped to another contract',
    };
  }
  if (
    record.filedYearIndex !== undefined &&
    record.filedDay !== undefined &&
    record.expiresYearIndex !== undefined &&
    record.expiresDay !== undefined
  ) {
    const startOrdinal = absoluteRunDay(record.filedYearIndex, record.filedDay);
    const endOrdinal = absoluteRunDay(
      record.expiresYearIndex,
      record.expiresDay,
    );
    const deliveryOrdinal = absoluteRunDay(
      contract.deliveryYearIndex ?? state.clock.yearIndex,
      contract.deliveryDay,
    );
    if (deliveryOrdinal < startOrdinal || deliveryOrdinal > endOrdinal) {
      return {
        eligible: false,
        reason: 'contract delivery day is outside the force-majeure window',
      };
    }
  }
  return { eligible: true };
}

/**
 * Production writer for `state.forceMajeure`. Validates the supplied tick
 * evidence against the eligibility gate and the same evidence status helper
 * used by the claim path; caller booleans never authorise a filing.
 */
export function fileForceMajeureRecord(
  state: FarmState,
  input: ForceMajeureFilingInput,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const zeroTicks = input.zeroTrafficabilityTicks;
  const windowTicks = input.windowTicks;
  if (
    !Number.isSafeInteger(zeroTicks) ||
    zeroTicks < 0 ||
    !Number.isSafeInteger(windowTicks) ||
    windowTicks < 1 ||
    typeof input.evidence !== 'string' ||
    input.evidence.trim().length === 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'force-majeure filing needs evidence and tick counts' },
    };
  }
  if (!forceMajeureEligible(zeroTicks, true)) {
    return {
      state,
      code: 'EVIDENCE_MISSING',
      data: { reason: 'no zero-trafficability ticks to file' },
    };
  }
  if (zeroTicks < windowTicks) {
    return {
      state,
      code: 'EVIDENCE_MISSING',
      data: {
        reason: 'zero-trafficability evidence does not cover the filed window',
        zeroTicks,
        windowTicks,
      },
    };
  }
  const claim = forceMajeureClaimStatus({
    filed: true,
    inspectorSignoff:
      (state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('safety_inspection_done:'),
      ) || state.notices.some((n) => n.code === 'SAFETY_INSPECTION_DONE'),
    weatherRecord: zeroTicks >= windowTicks,
  });
  if (!claim.granted) {
    return { state, code: 'EVIDENCE_MISSING', data: { status: claim.code } };
  }
  const windowDays = Math.max(1, Math.ceil(windowTicks / PHASES_PER_DAY));
  const startOrdinal = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  const endOrdinal = startOrdinal + windowDays - 1;
  const endParts = calendarPartsForOrdinal(endOrdinal);
  const recorded = {
    filed: true,
    zeroTicks,
    windowTicks,
    filedYearIndex: state.clock.yearIndex,
    filedDay: state.clock.day,
    expiresYearIndex: endParts.yearIndex,
    expiresDay: endParts.day,
    ...(input.contractId === undefined ? {} : { contractId: input.contractId }),
  };
  return {
    state: {
      ...state,
      forceMajeure: recorded,
      notices: [
        ...state.notices,
        {
          id: `NOTICE-FORCE-MAJEURE-FILED-${state.clock.yearIndex}-${state.clock.day}`,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'FORCE_MAJEURE_FILED',
          message: `Force majeure filed on ${zeroTicks} zero-trafficability ticks against a ${windowTicks}-tick window`,
        },
      ],
    },
    code: 'OK',
    data: { ...recorded, status: claim.code, evidence: input.evidence },
  };
}

/**
 * Removes buyer-default markers for one buyer's contracts after a granted
 * appeal. The mirror of the seller-side path: the blacklist clears in the
 * tool, and these markers clear here so the slate is clean on both sides.
 */
export function clearBuyerDefaultMarkers(
  applications: readonly string[],
  contracts: readonly ForwardMarketingContract[],
  buyer: string,
): string[] {
  const buyerContractIds = new Set(
    contracts
      .filter((contract) => contract.buyer === buyer)
      .map((contract) => buyerDefaultKey(contract.id)),
  );
  if (buyerContractIds.size === 0) return [...applications];
  return applications.filter((entry) => !buyerContractIds.has(entry));
}

/** Settles collection attempts scheduled after a buyer default. */
export function settleDueCollections(
  state: FarmState,
  postingClock: SimClock,
): FarmState {
  if (postingClock.phase !== 'evening') return state;
  const due = state.scheduled.filter(
    (item) =>
      item.kind === 'collection' &&
      (item.amountCents ?? 0) > 0 &&
      (item.dueYearIndex ?? postingClock.yearIndex) * 365 +
        (item.dueDay ?? 0) <=
        postingClock.yearIndex * 365 + postingClock.day,
  );
  if (due.length === 0) return state;
  let next = state;
  for (const item of due) {
    const amount = item.amountCents ?? 0;
    const ledger = postLedgerEntry(
      next.ledger,
      postingClock,
      `Collection received: ${item.productId ?? item.id}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: amount },
        { accountId: 'marketing', direction: 'credit', amountCents: amount },
      ],
      `COLLECTION:${item.id}`,
    );
    next = {
      ...next,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ledger,
      scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COLLECTION-${item.id}`,
          day: postingClock.day,
          yearIndex: postingClock.yearIndex,
          phase: postingClock.phase,
          code: 'COLLECTION_RECEIVED',
          message: `Collection from ${item.productId ?? 'buyer'} received (${amount}c)`,
        },
      ],
    };
  }
  return next;
}

/** Structured sign forward contract input exchanged between marketing contracts callers. */
export interface SignForwardContractInput {
  readonly cropId: string;
  readonly buyer: string;
  readonly quantity: number;
  readonly unit: string;
  readonly basePriceCentsPerUnit: number;
  readonly deliveryDay: number;
  readonly deliverySlot?: ContractDeliverySlot;
  readonly type?: ForwardMarketingContractType;
  readonly paymentDay?: number;
  /** Agreed basis (cents/unit over the delivery-day reference) for `basis`. */
  readonly basisCentsPerUnit?: number;
  /** Floor price (cents/unit) for `min_price`; defaults to the forward offer. */
  readonly floorPriceCentsPerUnit?: number;
  /** Buyer receiving capacity (same unit as quantity); over-capacity refused. */
  readonly capacityBu?: number;
  /** Quality spec: lots wetter than this moisture pct are skipped at settle. */
  readonly maxMoisturePct?: number;
}

/** Calculates the offered price for a forward crop contract. */
export function forwardOfferPriceCents(spotPriceCents: number): number {
  if (!Number.isSafeInteger(spotPriceCents) || spotPriceCents <= 0) {
    throw new RangeError(
      'forward offer spot price must be positive whole cents',
    );
  }
  const price = Math.round(
    (spotPriceCents * (10_000 + FORWARD_PREMIUM_BPS)) / 10_000,
  );
  if (!Number.isSafeInteger(price) || price <= 0) {
    throw new RangeError('forward offer price exceeds safe cents');
  }
  return price;
}

/**
 * Records an accepted forward contract.
 *
 * Contract quantity is deliberately not reserved against inventory: a forward
 * is a delivery commitment for future production, and only crop-share and
 * pending-haul work orders reserve lots
 * (`cropShareReservedQuantity`/`haulReservedQuantity`). The same bushels can
 * therefore be promised to several contracts or sold spot before delivery;
 * overcommitment is disclosed as intentional and settles as a shortfall with
 * the published penalty.
 */
export function signForwardContract(
  state: FarmState,
  input: SignForwardContractInput,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const type = input.type ?? 'forward';
  if (
    input.cropId.length === 0 ||
    input.buyer.trim().length === 0 ||
    input.unit.length === 0 ||
    input.unit === 'acre' ||
    !Number.isFinite(input.quantity) ||
    input.quantity <= 0 ||
    !Number.isSafeInteger(input.basePriceCentsPerUnit) ||
    input.basePriceCentsPerUnit <= 0 ||
    !Number.isSafeInteger(input.deliveryDay) ||
    input.deliveryDay < 1 ||
    input.deliveryDay > 365 ||
    (input.deliverySlot !== undefined &&
      !['morning', 'afternoon', 'evening'].includes(input.deliverySlot)) ||
    !['forward', 'deferred_pay', 'hta', 'basis', 'min_price'].includes(type) ||
    (type === 'deferred_pay' &&
      (!Number.isSafeInteger(input.paymentDay) ||
        (input.paymentDay ?? 0) < 1 ||
        (input.paymentDay ?? 0) > 365)) ||
    (type === 'forward' && input.paymentDay !== undefined)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'forward contract terms are invalid' },
    };
  }
  // Buyer capacity spec: the elevator/processor only receives to its cap.
  if (
    input.capacityBu !== undefined &&
    (!Number.isFinite(input.capacityBu) || input.capacityBu <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'contract capacityBu must be finite and positive' },
    };
  }
  if (
    input.capacityBu !== undefined &&
    input.quantity > input.capacityBu + 1e-9
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: {
        quantity: input.quantity,
        capacityBu: input.capacityBu,
        reason: 'contract quantity exceeds the buyer receiving capacity',
      },
    };
  }
  // Quality spec: a moisture ceiling the settlement path enforces lot by lot.
  if (
    input.maxMoisturePct !== undefined &&
    (!Number.isFinite(input.maxMoisturePct) ||
      input.maxMoisturePct < 0 ||
      input.maxMoisturePct > 100)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'contract maxMoisturePct must be between 0 and 100' },
    };
  }

  // One blacklist authority for signing and settlement: a score-band or
  // persisted-list block refuses a new contract, never only the list.
  const buyerBlock = buyerStandingBlock(state, input.buyer.trim());
  if (buyerBlock !== null) {
    const standing = getBuyerStanding(state, input.buyer.trim());
    return {
      state,
      code: 'BUYER_BLACKLISTED',
      data: {
        buyer: input.buyer.trim(),
        reason: 'buyer is blacklisted and cannot sign new contracts',
        blacklistCause: standing.blacklistCause,
        appealTool: 'appeal_contract_default',
        enablingTool: buyerBlock.enablingTool,
      },
    };
  }
  const dueYearIndex =
    input.deliveryDay < state.clock.day
      ? state.clock.yearIndex + 1
      : state.clock.yearIndex;
  const deliverySlot = input.deliverySlot ?? 'evening';
  const phaseOrder = {
    morning: 0,
    afternoon: 1,
    evening: 2,
    night: 3,
  } as const;
  if (
    input.deliveryDay === state.clock.day &&
    phaseOrder[deliverySlot] < phaseOrder[state.clock.phase]
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'delivery slot has already passed for this day' },
    };
  }
  const paymentYearIndex =
    type === 'deferred_pay' &&
    input.paymentDay !== undefined &&
    input.paymentDay <= input.deliveryDay
      ? dueYearIndex + 1
      : dueYearIndex;
  if (type === 'deferred_pay' && input.paymentDay === input.deliveryDay) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'deferred payment must follow delivery' },
    };
  }
  // Deferred-pay storage/service fee: months from delivery to payment, with the
  // published Jan-1 rule (a payment that rolls into the next crop year carries
  // no storage charge). The delivery-to-payment lag is bounded so an agent
  // cannot silently push settlement a full year out.
  let deferredStorageMonths = 0;
  let deferredStoragePaymentAfterJan1 = false;
  if (type === 'deferred_pay' && input.paymentDay !== undefined) {
    const lagDays =
      (paymentYearIndex - dueYearIndex) * 365 +
      (input.paymentDay - input.deliveryDay);
    if (lagDays > MAX_DEFERRED_PAYMENT_DAYS) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          reason: 'deferred payment exceeds the published deferral window',
          maxDeferralDays: MAX_DEFERRED_PAYMENT_DAYS,
          lagDays,
        },
      };
    }
    deferredStorageMonths = Math.max(0, Math.ceil(lagDays / 30));
    deferredStoragePaymentAfterJan1 = paymentYearIndex > dueYearIndex;
  }
  const market = state.market ?? createMarketState();
  const marketCropId = marketCrop(input.cropId);
  const spotPrice = marketPrice(market, marketCropId);
  // Contract economics are engine-priced: a caller base price cannot stand in
  // for a missing market quote, or the agent would set its own sale price.
  if (!(spotPrice > 0)) {
    return {
      state,
      code: 'NO_MARKET_QUOTE',
      data: {
        cropId: input.cropId,
        basePriceCentsPerUnit: input.basePriceCentsPerUnit,
        reason: 'no engine market quote for the contract crop',
      },
    };
  }
  if (
    type === 'basis' &&
    (input.basisCentsPerUnit === undefined ||
      !Number.isSafeInteger(input.basisCentsPerUnit))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'basis contracts require integer basisCentsPerUnit' },
    };
  }
  const ignoredArgs: string[] = [];
  // A floor or basis term the chosen contract type never consumes must be
  // disclosed here, not only by the tool wrapper: any direct engine caller
  // still learns the key was ignored (see lat.md ignored-argument policy).
  if (type !== 'min_price' && input.floorPriceCentsPerUnit !== undefined) {
    ignoredArgs.push('floorPriceCentsPerUnit', 'floor');
  }
  if (type !== 'basis' && input.basisCentsPerUnit !== undefined) {
    ignoredArgs.push('basisCentsPerUnit', 'basis');
  }
  // Reputation-aware signing terms: a trusted buyer's terms multiplier scales
  // the forward premium and the contract fees, neutral (50) is exactly 1 and
  // leaves every signed number bit-identical.
  const buyerStanding = getBuyerStanding(state, input.buyer.trim());
  const buyerTermsMultiplier = buyerStanding.termsMultiplier;
  const clearContractReview = contractReviewActive(state);
  const signingFeeMultiplier =
    Math.max(0.5, 2 - buyerTermsMultiplier) *
    (clearContractReview ? CLEAR_CONTRACT_REVIEW_FEE_MULTIPLIER : 1);
  const signingShortfallAdderCentsPerUnit = Math.max(
    0,
    Math.round(
      FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT * (2 - buyerTermsMultiplier),
    ),
  );
  let priceCentsPerUnit: number;
  let boundedBasisCentsPerUnit = input.basisCentsPerUnit;
  try {
    const baseOfferPriceCents = forwardOfferPriceCents(spotPrice);
    const forwardPremiumCents = baseOfferPriceCents - spotPrice;
    const reviewedOfferPriceCents = clearContractReview
      ? Math.max(
          1,
          Math.round(
            (baseOfferPriceCents *
              (10_000 + CLEAR_CONTRACT_REVIEW_PREMIUM_BPS)) /
              10_000,
          ),
        )
      : baseOfferPriceCents;
    const offerPriceCents = Math.max(
      1,
      Math.round(
        reviewedOfferPriceCents +
          forwardPremiumCents * (buyerTermsMultiplier - 1),
      ),
    );
    if (type === 'min_price') {
      const callerFloor = input.floorPriceCentsPerUnit;
      if (
        callerFloor !== undefined &&
        (!Number.isSafeInteger(callerFloor) || callerFloor <= 0)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            reason: 'min-price floor must be a positive whole cent amount',
            ignoredArgs: ['floorPriceCentsPerUnit', 'floor'],
          },
        };
      }
      const halfWidthCents = Math.round(
        (offerPriceCents * FORWARD_TERM_BANDS.floorBandBps) / 10_000,
      );
      const floorLow = Math.max(1, offerPriceCents - halfWidthCents);
      const floorHigh = offerPriceCents + halfWidthCents;
      priceCentsPerUnit =
        callerFloor === undefined
          ? offerPriceCents
          : Math.min(floorHigh, Math.max(floorLow, callerFloor));
      if (callerFloor !== undefined && priceCentsPerUnit !== callerFloor) {
        ignoredArgs.push('floorPriceCentsPerUnit', 'floor');
      }
    } else if (type === 'basis') {
      const cap = FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu;
      const callerBasis = input.basisCentsPerUnit ?? 0;
      boundedBasisCentsPerUnit = Math.min(cap, Math.max(-cap, callerBasis));
      if (boundedBasisCentsPerUnit !== callerBasis) {
        ignoredArgs.push('basisCentsPerUnit', 'basis');
      }
      priceCentsPerUnit = spotPrice;
    } else {
      priceCentsPerUnit = type === 'forward' ? offerPriceCents : spotPrice;
    }
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { message: errorMessage(error) },
    };
  }
  if (
    !Number.isSafeInteger(priceCentsPerUnit) ||
    priceCentsPerUnit <= 0 ||
    !Number.isSafeInteger(Math.round(input.quantity * priceCentsPerUnit)) ||
    Math.round(input.quantity * priceCentsPerUnit) <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'forward contract notional must be positive safe cents' },
    };
  }
  // The caller-supplied base price never drives the contract price: the
  // engine quote does. Disclose the ignored key whenever the two differ.
  if (input.basePriceCentsPerUnit !== priceCentsPerUnit) {
    ignoredArgs.push('basePriceCentsPerUnit');
  }
  let next = state;
  let minPriceFeeCents = 0;
  if (type === 'min_price') {
    // Floor premium due at signing; the floor itself settles at delivery. The
    // calibrated premium/service sum is capped by the published 150 bps fee.
    const perUnitFeeCents =
      effectiveMinimumPriceFeeCentsPerBu(priceCentsPerUnit);
    const feeCents = Math.max(
      1,
      Math.round(input.quantity * perUnitFeeCents * signingFeeMultiplier),
    );
    minPriceFeeCents = feeCents;
    if (next.finance.cashCents < feeCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: { requiredCents: feeCents },
      };
    }
    const ledger = postLedgerEntry(
      next.ledger,
      next.clock,
      'Min-price floor fee',
      [
        { accountId: 'marketing', direction: 'debit', amountCents: feeCents },
        { accountId: 'cash', direction: 'credit', amountCents: feeCents },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }

  // State-scoped monotonic id: a settled/removed contract cannot cause a
  // later contract to reuse its sequence on the same day.
  let highestContractSequence = 0;
  for (const existing of market.contracts ?? []) {
    const match = /^FWD-\d+-\d+-(\d{4,})$/.exec(existing.id);
    if (match === null) continue;
    const sequence = Number(match[1]);
    if (Number.isSafeInteger(sequence) && sequence > highestContractSequence) {
      highestContractSequence = sequence;
    }
  }
  const id = `FWD-${state.clock.yearIndex}-${state.clock.day}-${String(
    highestContractSequence + 1,
  ).padStart(4, '0')}`;
  const storedType: ForwardMarketingContractType =
    type === 'hta' || type === 'basis' || type === 'min_price'
      ? 'forward'
      : type;
  const contract: ForwardMarketingContract = {
    id,
    type: storedType,
    ...(storedType === type ? {} : { pricingVariant: type }),
    cropId: input.cropId,
    buyer: input.buyer.trim(),
    quantity: input.quantity,
    unit: input.unit,
    priceCentsPerUnit,
    deliveryYearIndex: dueYearIndex,
    deliveryDay: input.deliveryDay,
    ...(input.deliverySlot === undefined
      ? {}
      : { deliverySlot: input.deliverySlot }),
    ...(type === 'basis' && boundedBasisCentsPerUnit !== undefined
      ? { basisCentsPerUnit: boundedBasisCentsPerUnit }
      : {}),
    ...(input.capacityBu === undefined ? {} : { capacityBu: input.capacityBu }),
    ...(input.maxMoisturePct === undefined
      ? {}
      : { maxMoisturePct: input.maxMoisturePct }),
    ...(type === 'deferred_pay'
      ? {
          paymentYearIndex,
          paymentDay: input.paymentDay,
          receivableCents: 0,
        }
      : {}),
    status: 'open',
    deliveredQuantity: 0,
    grossDeliveredQuantity: 0,
    scaleShrinkQuantity: 0,
    dryingFeeCents: 0,
    shortfallQuantity: 0,
    settlementCents: null,
  };
  const contracts = [...(market.contracts ?? []), contract];
  let finalBase = next;
  let basisFeeCents = 0;
  let deferredStorageFeeCents = 0;
  if (type === 'basis') {
    // The published basis-lock fee is charged once per contract, after the id
    // exists so the ledger once-key is contract-scoped.
    basisFeeCents = Math.round(
      input.quantity * basisLockFeeCentsPerBu() * signingFeeMultiplier,
    );
    if (basisFeeCents > 0) {
      if (finalBase.finance.cashCents < basisFeeCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: basisFeeCents },
        };
      }
      const basisLedger = postLedgerEntry(
        finalBase.ledger,
        finalBase.clock,
        `Basis lock fee ${id}`,
        [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: basisFeeCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: basisFeeCents,
          },
        ],
        `basis-lock-fee:${id}`,
      );
      finalBase = {
        ...finalBase,
        ledger: basisLedger,
        finance: {
          ...finalBase.finance,
          cashCents: accountBalanceCents(basisLedger, 'cash'),
        },
      };
    }
  }
  if (type === 'deferred_pay' && deferredStorageMonths > 0) {
    deferredStorageFeeCents = Math.round(
      deferredPayStorageFeeCents(
        input.quantity,
        deferredStorageMonths,
        deferredStoragePaymentAfterJan1,
      ) * signingFeeMultiplier,
    );
    if (deferredStorageFeeCents > 0) {
      if (finalBase.finance.cashCents < deferredStorageFeeCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: deferredStorageFeeCents },
        };
      }
      const storageLedger = postLedgerEntry(
        finalBase.ledger,
        finalBase.clock,
        `Deferred-pay storage fee ${id}`,
        [
          {
            accountId: 'storage',
            direction: 'debit',
            amountCents: deferredStorageFeeCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: deferredStorageFeeCents,
          },
        ],
        `deferred-pay-storage:${id}`,
      );
      finalBase = {
        ...finalBase,
        ledger: storageLedger,
        finance: {
          ...finalBase.finance,
          cashCents: accountBalanceCents(storageLedger, 'cash'),
        },
      };
    }
  }
  const signingFeeCents =
    minPriceFeeCents + basisFeeCents + deferredStorageFeeCents;
  const signedContract: ForwardMarketingContract = {
    ...contract,
    signingFeeCents,
  };
  const contractsWithFees = contracts.map((candidate) =>
    candidate.id === id ? signedContract : candidate,
  );
  const priorMarketPaths = finalBase.extendedSystems?.marketSalePaths;
  const deliverySlotForNotice = input.deliverySlot ?? 'evening';
  const signNotice: NoticeState = {
    id: `NOTICE-CONTRACT-SIGNED-${id}`,
    day: state.clock.day,
    yearIndex: state.clock.yearIndex,
    phase: state.clock.phase,
    code: 'CONTRACT_SIGNED',
    message:
      `Forward contract ${id} signed; settles automatically in the ` +
      `${deliverySlotForNotice} phase of day ${input.deliveryDay}`,
    enablingTool: 'get_contract_terms',
  };
  return {
    state: {
      ...finalBase,
      ...(finalBase.notices.some((notice) => notice.id === signNotice.id)
        ? {}
        : { notices: [...finalBase.notices, signNotice] }),
      extendedSystems: {
        ...finalBase.extendedSystems,
        marketSalePaths: {
          ...priorMarketPaths,
          contracts: (priorMarketPaths?.contracts ?? 0) + 1,
        },
      },
      market: { ...market, contracts: contractsWithFees },
    },
    code: 'OK',
    data: {
      ...signedContract,
      type,
      termsMultiplier: buyerTermsMultiplier,
      signingFeeMultiplier,
      signingFeeCents,
      shortfallAdderCentsPerUnit: signingShortfallAdderCentsPerUnit,
      contractReviewApplied: clearContractReview,
      ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
      ...(type === 'basis'
        ? {
            appliedBasisCentsPerUnit: boundedBasisCentsPerUnit,
            basisFeeCents,
          }
        : {}),
      ...(type === 'min_price'
        ? {
            appliedFloorCentsPerUnit: priceCentsPerUnit,
            minPriceFeeBps: MIN_PRICE_FEE_BPS,
            minPriceFeeCents,
            effectiveMinPriceFeeCentsPerBu:
              effectiveMinimumPriceFeeCentsPerBu(priceCentsPerUnit),
          }
        : {}),
      ...(type === 'deferred_pay'
        ? {
            deferredStorageFeeCents,
            deferredStorageMonths,
            deferredStoragePaymentAfterJan1,
          }
        : {}),
    },
  };
}

// @lat: [[events-markets#Markets and risks#Contracts and futures]]
/**
 * Locks the delivery-day reference price on an HTA contract. Unpriced HTAs
 * settle at the delivery-day spot; pricing early removes the upside.
 */
export function priceHtaContract(
  state: FarmState,
  contractId: string,
  signalRef?: string,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const market = state.market ?? createMarketState();
  const index = (market.contracts ?? []).findIndex(
    (candidate) => candidate.id === contractId,
  );
  const contract = (market.contracts ?? [])[index];
  if (contract === undefined || contractPricingType(contract) !== 'hta') {
    return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
  }
  if (contract.status !== 'open') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { contractId, status: contract.status },
    };
  }
  if (contract.htaPriced === true) {
    // The lock is one-shot: re-pricing would let the agent hold a free
    // option and lock again on the best spot day.
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        contractId,
        reason: 'HTA contract is already priced',
        alreadyPriced: true,
      },
    };
  }
  const spot =
    marketPrice(market, marketCrop(contract.cropId)) ??
    contract.priceCentsPerUnit;
  if (!(spot > 0)) {
    return {
      state,
      code: 'INVALID_PRICE',
      data: { contractId, reason: 'no reference price available' },
    };
  }
  const decision =
    signalRef === undefined || signalRef.length === 0
      ? undefined
      : adviceHtaDecision(
          state,
          signalRef,
          { yearIndex: state.clock.yearIndex, day: state.clock.day },
          spot,
        );
  if (decision !== undefined && !decision.ok) {
    return {
      state,
      code: decision.code,
      data: { contractId, signalRef, reason: decision.reason },
    };
  }
  if (
    decision?.ok === true &&
    marketCrop(decision.signal.subjectId ?? 'corn') !==
      marketCrop(contract.cropId)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        contractId,
        signalRef,
        rejectionCode: 'ADVICE_SUBJECT_MISMATCH',
        contractCrop: marketCrop(contract.cropId),
        signalSubjectId: marketCrop(decision.signal.subjectId ?? 'corn'),
        reason: 'HTA advice must be grounded in the contracted crop',
      },
    };
  }
  const lockedPrice = decision?.ok === true ? decision.appliedValue : spot;
  // The published HTA lock fee is a real cost of locking the basis, charged
  // once per contract (the already-priced guard above is the one-shot gate and
  // the ledger once-key makes a replay idempotent).
  const lockFeeCents = Math.round(contract.quantity * htaLockFeeCentsPerBu());
  const priced: ForwardMarketingContract = {
    ...contract,
    priceCentsPerUnit: lockedPrice,
    htaPriced: true,
    ...(lockFeeCents > 0
      ? { signingFeeCents: (contract.signingFeeCents ?? 0) + lockFeeCents }
      : {}),
  };
  if (lockFeeCents > 0 && state.finance.cashCents < lockFeeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        contractId,
        requiredCents: lockFeeCents,
        cashCents: state.finance.cashCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const lockLedger =
    lockFeeCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `HTA lock fee ${contractId}`,
          [
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: lockFeeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: lockFeeCents,
            },
          ],
          `hta-lock-fee:${contractId}`,
        )
      : state.ledger;
  return {
    state: {
      ...state,
      ledger: lockLedger,
      finance: {
        ...state.finance,
        cashCents:
          lockFeeCents > 0
            ? accountBalanceCents(lockLedger, 'cash')
            : state.finance.cashCents,
      },
      market: {
        ...market,
        contracts: (market.contracts ?? []).map((candidate, candidateIndex) =>
          candidateIndex === index ? priced : candidate,
        ),
      },
    },
    code: 'OK',
    data:
      decision?.ok === true
        ? {
            ...priced,
            signalRef,
            appliedValue: decision.appliedValue,
            lockFeeCents,
          }
        : { ...priced, lockFeeCents },
  };
}

/** Pays forward contracts whose settlement date has arrived. */
export function settleDueForwardContracts(
  state: FarmState,
  postingClock: SimClock,
  grainHandling?: GrainHandlingCatalog,
): FarmState {
  // Scheduled collection receipts always settle, even when the save carries
  // no contracts array: a persisted receivable must not be stranded by a
  // missing market bucket.
  let next = settleDueCollections(state, postingClock);
  if (next.market?.contracts === undefined) {
    return next;
  }
  // A buyback lien exists only while its contract is unsettled; the penalty
  // itself is already carried by the payable, so a settled contract releases it.
  const settledContractIds = new Set(
    (next.market?.contracts ?? [])
      .filter((contract) => contract.status !== 'open')
      .map((contract) => contract.id),
  );
  if (
    settledContractIds.size > 0 &&
    next.scheduled.some((item) => item.kind === 'contract_buyback_lien')
  ) {
    next = {
      ...next,
      scheduled: next.scheduled.filter(
        (item) =>
          item.kind !== 'contract_buyback_lien' ||
          !settledContractIds.has(
            item.id.startsWith('LIEN-') ? item.id.slice('LIEN-'.length) : '',
          ),
      ),
    };
  }
  const duePayments =
    postingClock.phase === 'evening'
      ? (next.market?.contracts ?? []).filter(
          (contract) =>
            contract.type === 'deferred_pay' &&
            (contract.receivableCents ?? 0) > 0 &&
            contract.paymentYearIndex !== undefined &&
            contract.paymentDay !== undefined &&
            (contract.paymentYearIndex < postingClock.yearIndex ||
              (contract.paymentYearIndex === postingClock.yearIndex &&
                contract.paymentDay <= postingClock.day)),
        )
      : [];
  for (const contract of duePayments) {
    const receivableCents = contract.receivableCents ?? 0;
    const defaultMarker = buyerDefaultKey(contract.id);
    let applications = next.programsState?.applications ?? [];
    let buyerDefaults = applications.includes(defaultMarker);
    // Production trigger for the buyer-default cascade: a buyer whose recorded
    // delivery standing has fallen below the solvency floor fails to pay on
    // the due date. The marker is stamped once here so the haircut, blacklist,
    // standing hit and appeal evidence all become reachable from public tools.
    if (!buyerDefaults && buyerSolvencyFailed(next, contract.buyer)) {
      applications = [...applications, defaultMarker];
      next = {
        ...next,
        programsState: {
          applications,
          funds: next.programsState?.funds ?? {},
        },
      };
      buyerDefaults = true;
    }
    const haircutCents = buyerDefaults
      ? Math.round(receivableCents * BUYER_DEFAULT_HAIRCUT_PCT)
      : 0;
    const paidCents = receivableCents - haircutCents;
    const ledger = postLedgerEntry(
      next.ledger,
      postingClock,
      buyerDefaults
        ? `Deferred payment received (buyer default haircut ${haircutCents}c): ${contract.id}`
        : `Deferred payment received: ${contract.id}`,
      [
        {
          accountId: 'cash',
          direction: 'debit',
          amountCents: paidCents,
        },
        ...(haircutCents > 0
          ? [
              {
                accountId: 'marketing',
                direction: 'debit' as const,
                amountCents: haircutCents,
              },
            ]
          : []),
        {
          accountId: 'receivables',
          direction: 'credit',
          amountCents: receivableCents,
        },
      ],
      `DEFERRED-PAY:${contract.id}`,
    );
    next = {
      ...next,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      ledger,
      market: {
        ...(next.market ?? createMarketState()),
        contracts: (next.market?.contracts ?? []).map((candidate) =>
          candidate.id === contract.id
            ? {
                ...candidate,
                status:
                  candidate.status === 'pending_payment'
                    ? 'settled'
                    : candidate.status,
                receivableCents: 0,
              }
            : candidate,
        ),
      },
    };
    if (buyerDefaults) {
      // Buyer-side default mirrors the seller path: the receivable takes the published
      // haircut, the buyer takes a standing hit and is blacklisted (appealable via appeal_contract_default), and a loss notice is filed; no lien lock is invented.
      // The published haircut is a permanent write-off: BUYER_DEFAULT_COLLECTION_RECOVERY_PCT
      // is 0, so the default loss lands immediately and no collection row is booked.
      const prior = next.extendedSystems?.marketSalePaths;
      const currentStanding =
        prior?.counterpartyStanding?.[contract.buyer] ?? 70;
      next = {
        ...next,
        extendedSystems: {
          ...next.extendedSystems,
          marketSalePaths: {
            contracts: prior?.contracts ?? 0,
            ...prior,
            defaults: (prior?.defaults ?? 0) + 1,
            blacklistedBuyers: prior?.blacklistedBuyers?.includes(
              contract.buyer,
            )
              ? prior.blacklistedBuyers
              : [...(prior?.blacklistedBuyers ?? []), contract.buyer],
            counterpartyStanding: {
              ...(prior?.counterpartyStanding ?? {}),
              [contract.buyer]: Math.max(0, currentStanding - 25),
            },
          },
        },
        notices: [
          ...next.notices,
          {
            id: `NOTICE-BUYER-DEFAULT-${contract.id}`,
            day: postingClock.day,
            yearIndex: postingClock.yearIndex,
            phase: postingClock.phase,
            code: 'BUYER_DEFAULT',
            message: `Buyer ${contract.buyer} defaulted on ${contract.id}; receivable haircut ${haircutCents}c`,
          },
          ...(haircutCents > 0
            ? [
                {
                  id: `NOTICE-BUYER-DEFAULT-WRITEOFF-${contract.id}`,
                  day: postingClock.day,
                  yearIndex: postingClock.yearIndex,
                  phase: postingClock.phase,
                  code: 'BUYER_DEFAULT_WRITE_OFF',
                  message: `${haircutCents}c of ${contract.id} is permanently written off under the published buyer-default haircut`,
                },
              ]
            : []),
        ],
      };
      next = recordDefaultReputation(
        next,
        standingKeyForBuyer(next, contract.buyer),
        haircutCents,
      );
    }
  }
  const relievedDue = (next.market?.contracts ?? []).filter(
    (contract) =>
      (contract.status as string) === 'relieved' &&
      // Reconciliation is idempotent: once the once-keyed posting has landed
      // the contract keeps its excused status and carries the posted cents, so
      // a later tick must not re-enter this branch (C-01).
      contract.reconciliationCents === undefined &&
      (contract.deliveryYearIndex < postingClock.yearIndex ||
        (contract.deliveryYearIndex === postingClock.yearIndex &&
          contract.deliveryDay <= postingClock.day)),
  );
  for (const contract of relievedDue) {
    const reconciliationCents = forceMajeureReconciliationCents(
      Math.max(0, contract.quantity - (contract.deliveredQuantity ?? 0)),
    );
    // Relief is not free: the published reconciliation is charged to cash and
    // any shortfall is carried as accounts payable so relief can never drive
    // the cash account negative (same guard as cancel_forward_contract).
    const cashBeforeCents = accountBalanceCents(next.ledger, 'cash');
    const cashPaidCents = Math.min(
      Math.max(0, cashBeforeCents),
      reconciliationCents,
    );
    const accruedCents = reconciliationCents - cashPaidCents;
    const ledger = payOrAccrue(
      next.ledger,
      postingClock,
      `Force-majeure reconciliation: ${contract.id}`,
      'marketing',
      reconciliationCents,
      { onceKey: `FORCE-MAJEURE-RECON:${contract.id}` },
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-FORCE-MAJEURE-RECONCILIATION-${contract.id}`,
          day: postingClock.day,
          yearIndex: postingClock.yearIndex,
          phase: postingClock.phase,
          code: 'FORCE_MAJEURE_RECONCILIATION',
          message:
            `${contract.id}: ${reconciliationCents}c relief reconciliation posted ` +
            `${accruedCents === 0 ? 'to cash' : accruedCents === reconciliationCents ? 'to accounts payable' : `${cashPaidCents}c to cash and ${accruedCents}c to accounts payable`}`,
        },
      ],
      market: {
        ...(next.market ?? createMarketState()),
        contracts: (next.market?.contracts ?? []).map((candidate) =>
          candidate.id === contract.id
            ? ({
                ...candidate,
                // Relief is a closed excused status: delivery, shortfall and
                // money stay at zero. Coercing to `settled` with a zero
                // reconciled quantity violated the settled invariant (C-01).
                status: 'relieved',
                reconciliationCents,
              } as ForwardMarketingContract)
            : candidate,
        ),
      },
    };
  }
  const dueContracts = (next.market?.contracts ?? []).filter(
    (contract) =>
      contract.status === 'open' &&
      (contract.deliverySlot ?? 'evening') === postingClock.phase &&
      (contract.deliveryYearIndex < postingClock.yearIndex ||
        (contract.deliveryYearIndex === postingClock.yearIndex &&
          contract.deliveryDay <= postingClock.day)),
  );
  if (dueContracts.length === 0) return next;

  const updates = new Map<string, ForwardMarketingContract>();
  const blockedNotices: NoticeState[] = [];
  for (const contract of dueContracts) {
    // Structural gate first: a blacklisted buyer cannot settle a forward
    // delivery, and no shortfall penalty is assessed on the blocked contract.
    // A bare skip would leave the contract overdue with no visible cause, so
    // one persisted notice names the appeal tool that can unblock it.
    const block = buyerStandingBlock(next, contract.buyer);
    if (block !== null) {
      const noticeId = `NOTICE-CONTRACT-BUYER-BLOCKED-${contract.id}`;
      if (!next.notices.some((notice) => notice.id === noticeId)) {
        blockedNotices.push({
          id: noticeId,
          day: postingClock.day,
          yearIndex: postingClock.yearIndex,
          phase: postingClock.phase,
          code: 'CONTRACT_BUYER_BLOCKED',
          message: `Forward contract ${contract.id} is due but buyer ${contract.buyer} is suspended (${block.code}); appeal to resume delivery`,
          ...(block.enablingTool.length > 0
            ? { enablingTool: block.enablingTool }
            : {}),
        });
      }
      continue;
    }
    // HTA/basis/min-price settle against the delivery-day reference: unpriced
    // HTA floats with spot, basis adds the agreed spread, min-price takes the
    // better of its floor and spot. Priced HTAs keep their locked price.
    const deliverySpot =
      marketPrice(
        next.market ?? createMarketState(),
        marketCrop(contract.cropId),
      ) || contract.priceCentsPerUnit;
    const effectiveType = contractPricingType(contract);
    const effectiveBasePrice =
      effectiveType === 'hta' && !contract.htaPriced
        ? deliverySpot
        : effectiveType === 'basis'
          ? deliverySpot + (contract.basisCentsPerUnit ?? 0)
          : effectiveType === 'min_price'
            ? Math.max(contract.priceCentsPerUnit, deliverySpot)
            : contract.priceCentsPerUnit;
    // Reputation is read from persisted state, never from a caller: a trusted
    // buyer pays a small premium and earns friendlier shortfall terms. Neutral
    // (50) multipliers are exactly 1.0, so default runs are unchanged.
    const standing = getBuyerStanding(next, contract.buyer);
    const reputationBasePrice = Math.max(
      1,
      Math.round(effectiveBasePrice * standing.priceMultiplier),
    );
    let remaining = contract.quantity;
    let deliveredQuantity = 0;
    let grossDeliveredQuantity = 0;
    let moistureRejectedQuantity = 0;
    let lienBlockedQuantity = 0;
    let scaleShrinkQuantity = 0;
    let dryingFeeCents = 0;
    let revenueCents = 0;
    let receivableCents = 0;
    // Shared lot-settlement parity: a forward outlet must refuse the same lots
    // the spot/direct outlets refuse (byproduct non-sale, food-safety hold,
    // severe wet-baling hazard, blocked contract review). A refused lot is
    // excused like a lien-blocked lot: skipped, counted as shortfall, and its
    // recovery tool surfaced on the `CONTRACT_DEFAULT` notice.
    const byproductGate = byproductSaleGate(contract.cropId);
    const reviewGate = contractReviewBlock(next);
    let blockedGateCode: string | undefined;
    let blockedGateEnablingTool: string | undefined;
    if (!byproductGate.sellable) {
      blockedGateCode = byproductGate.code;
      blockedGateEnablingTool = byproductGate.enablingTool;
    } else if (reviewGate !== null) {
      blockedGateCode = reviewGate.code;
      blockedGateEnablingTool = reviewGate.enablingTool;
    }
    for (const lot of next.inventory) {
      if (
        remaining <= 0 ||
        blockedGateCode !== undefined ||
        lot.productId !== contract.cropId ||
        lot.unit !== contract.unit ||
        lot.quantity <= 0
      ) {
        continue;
      }
      const availableQuantity = Math.max(
        0,
        lot.quantity -
          cropShareReservedQuantity(next, lot.id) -
          haulReservedQuantity(next, lot.id),
      );
      if (availableQuantity <= 0) continue;
      if (
        !lienSaleGuard(next.programsState?.applications ?? [], lot.id).allowed
      ) {
        lienBlockedQuantity += Math.min(remaining, availableQuantity);
        continue;
      }
      if (lot.storageQuality?.handlingClass === 'forage') {
        const forageMoisture =
          lot.storageQuality.moisturePct ?? lot.moisturePct ?? null;
        if (
          typeof forageMoisture === 'number' &&
          Number.isFinite(forageMoisture) &&
          forageMoisture >= WET_BALING_SEVERE_MOISTURE_PCT
        ) {
          blockedGateCode = 'WET_BALING_COMBUSTION_RISK';
          blockedGateEnablingTool = 'manage_forage';
          continue;
        }
      }
      const holdBlock = lotConsumptionBlock(lot, postingClock, {
        state: next,
        requireTraceability: residueTestRequired(lot.productId),
      });
      if (holdBlock !== null) {
        blockedGateCode = holdBlock.code;
        blockedGateEnablingTool = holdBlock.enablingTool;
        continue;
      }
      const handlingProfile = grainHandling?.profiles.find(
        (profile) =>
          profile.crop_id === contract.cropId ||
          (contract.cropId === 'corn_early' && profile.crop_id === 'corn'),
      );
      const elevatorEligible =
        lot.unit === 'bu' &&
        (handlingProfile?.handling_class === 'grain' ||
          handlingProfile?.handling_class === 'oilseed');
      const moisturePct = lot.moisturePct;
      const dryingGate = handlingProfile?.elevator_drying_gate_pct;
      const severeGate = handlingProfile?.elevator_severe_moisture_pct;
      // Contract moisture-spec rejections are excused: the buyer refused those
      // bushels at the agreed gate, so they are not an undelivered promise.
      // This check must precede the severe elevator safety gate so a lot
      // wetter than `elevator_severe_moisture_pct` is still recorded as a
      // moisture rejection (excused) rather than silently becoming shortfall.
      // The excused quantity is capped at the contract's remaining unaccounted
      // bushels: a wet lot larger than the contract must never push
      // `moistureRejectedQuantity` past the contract quantity, or the
      // settlement reconciliation identity breaks.
      if (
        typeof moisturePct === 'number' &&
        typeof contract.maxMoisturePct === 'number' &&
        moisturePct > contract.maxMoisturePct
      ) {
        const rejected = Math.min(availableQuantity, Math.max(0, remaining));
        moistureRejectedQuantity += rejected;
        remaining = Math.max(0, remaining - rejected);
        continue;
      }
      if (
        elevatorEligible &&
        typeof moisturePct === 'number' &&
        typeof severeGate === 'number' &&
        moisturePct > severeGate
      ) {
        continue;
      }
      const shrinkRate =
        handlingProfile?.elevator_shrink_pct_per_moisture_point;
      const shrinkPctPerPoint =
        shrinkRate === null || shrinkRate === undefined
          ? null
          : (shrinkRate.min + shrinkRate.max) / 2;
      let quantity = Math.min(remaining, availableQuantity);
      let paidQuantity = quantity;
      if (
        elevatorEligible &&
        typeof moisturePct === 'number' &&
        typeof dryingGate === 'number'
      ) {
        // Tender at most the contract's remaining gross bushels; the scale
        // shrink then reduces the paid bushels. Inflating the tendered gross to
        // cover shrink would break `grossDelivered == delivered + shrink` and
        // the contract reconciliation identity.
        quantity = Math.min(availableQuantity, remaining);
        const scaleSettlement = elevatorScaleShrink(
          quantity,
          moisturePct,
          dryingGate,
          shrinkPctPerPoint,
        );
        paidQuantity = Math.min(remaining, scaleSettlement.paidQuantityBu);
      }
      // Inventory holds integer quantities; elevator shrink produces floats,
      // so round delivered gross quantity before it reaches the sale ledger.
      quantity = toScaledInteger(quantity, 1, 'forward delivery quantity');
      const feeRate =
        handlingProfile?.elevator_drying_fee_cents_per_bu_per_point;
      const dryingFeeCentsForLot =
        elevatorEligible &&
        typeof moisturePct === 'number' &&
        typeof dryingGate === 'number'
          ? elevatorDryingFeeCents(
              quantity,
              moisturePct,
              dryingGate,
              feeRate === null || feeRate === undefined
                ? null
                : (feeRate.min + feeRate.max) / 2,
            )
          : 0;
      // Forward/co-op delivery settles through the same quality authority as
      // spot: the sugar/tare value factor, grade haircut and root storage dock
      // all apply to a due contract instead of a grade-only quote.
      const settledPricing = settledLotPriceCents({
        ...lotQualityPricingInputs(lot, true),
        quantity: paidQuantity,
        ...(lot.valueCents === undefined ? {} : { valueCents: lot.valueCents }),
        ...(typeof (lot as { valueCentsPerUnit?: unknown })
          .valueCentsPerUnit === 'number'
          ? {
              valueCentsPerUnit: (lot as { valueCentsPerUnit?: number | null })
                .valueCentsPerUnit,
            }
          : {}),
        ...(typeof (lot as { settledValueFactor?: unknown })
          .settledValueFactor === 'number'
          ? {
              settledValueFactor: (
                lot as { settledValueFactor?: number | null }
              ).settledValueFactor,
              stateDerivedValueFactor: true,
            }
          : {}),
        basePriceCentsPerUnit: reputationBasePrice,
        grade: lot.grade ?? 'US No. 1',
        marketPriceCentsPerUnit: reputationBasePrice,
      });
      if (settledPricing.refusal !== undefined) continue;
      const priceCentsPerUnit = settledPricing.priceCentsPerUnit;
      const sale = (() => {
        try {
          return sellSpotLot(
            next,
            lot.id,
            contract.cropId,
            quantity,
            priceCentsPerUnit,
            postingClock,
            dryingFeeCentsForLot,
            paidQuantity,
            `Forward contract delivery: ${contract.id}`,
            contract.type === 'deferred_pay' ? 'receivables' : 'cash',
            false,
            // The price is the persisted contract price adjusted by buyer
            // standing and grade, never an agent-supplied mark, so a locked
            // forward must not be truncated to 2x a collapsed spot quote.
            true,
          );
        } catch (error) {
          // A documented refusal (quality hold, reservation, no quote) counts
          // toward the contract shortfall; ledger or invariant faults rethrow.
          if (error instanceof ToolInputError) return null;
          throw error;
        }
      })();
      if (sale === null) continue;
      next = sale.state;
      deliveredQuantity += sale.paidQuantity;
      grossDeliveredQuantity += quantity;
      scaleShrinkQuantity += sale.scaleShrinkQuantity;
      dryingFeeCents += sale.dryingFeeCents;
      remaining = Math.max(
        0,
        contract.quantity - grossDeliveredQuantity - moistureRejectedQuantity,
      );
      revenueCents += sale.revenueCents;
      if (contract.type === 'deferred_pay') {
        receivableCents += sale.revenueCents;
      }
    }

    const excusedQuantity = Math.min(
      contract.quantity,
      moistureRejectedQuantity,
    );
    const remainingQuantity = Math.max(
      0,
      contract.quantity - excusedQuantity - grossDeliveredQuantity,
    );
    const shortfallQuantity = remainingQuantity <= 1e-8 ? 0 : remainingQuantity;
    const spotPrice =
      marketPrice(
        next.market ?? createMarketState(),
        marketCrop(contract.cropId),
      ) || contract.priceCentsPerUnit;
    const shortfallAdder = Math.max(
      0,
      Math.round(
        FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT *
          (2 - standing.termsMultiplier),
      ),
    );
    const buybackPrice = spotPrice + shortfallAdder;
    const penaltyCents = Math.round(shortfallQuantity * buybackPrice);
    if (!Number.isSafeInteger(penaltyCents)) {
      throw new RangeError(`forward contract ${contract.id} penalty is unsafe`);
    }
    const buybackPayableId = `BUYBACK-${contract.id}`;
    let buybackCashPaidCents = 0;
    if (penaltyCents > 0) {
      // Cash covers what it can; the remainder is carried as a payable so a
      // buyback cannot drive cash arbitrarily negative.
      buybackCashPaidCents = Math.min(
        Math.max(0, accountBalanceCents(next.ledger, 'cash')),
        penaltyCents,
      );
      const settledLedger = payOrAccrue(
        next.ledger,
        postingClock,
        `Forward shortfall buyback settled ${buybackPayableId}: ${contract.id}`,
        'marketing',
        penaltyCents,
      );
      next = {
        ...next,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(settledLedger, 'cash'),
        },
        ledger: settledLedger,
      };
    }
    if (shortfallQuantity > 0) {
      const buybackAccruedCents = penaltyCents - buybackCashPaidCents;
      const buybackPostingDetail =
        buybackAccruedCents === 0
          ? `paid from cash (${buybackPayableId})`
          : buybackCashPaidCents === 0
            ? `posted to payable ${buybackPayableId}`
            : `${buybackCashPaidCents}c paid from cash, ${buybackAccruedCents}c posted to payable ${buybackPayableId}`;
      const applications = next.programsState?.applications ?? [];
      // A seller shortfall is the farm's own failure to deliver. It must never
      // be stamped as a buyer default: that marker drives the receivable
      // haircut in `settleDueForwardContracts` and would clobber the farm's own
      // money. Only a real buyer non-payment writes `buyer_default:`.
      if (!applications.includes(sellerShortfallKey(contract.id))) {
        next = {
          ...next,
          programsState: {
            applications: [...applications, sellerShortfallKey(contract.id)],
            funds: next.programsState?.funds ?? {},
          },
        };
      }
      // A seller shortfall is the farm's own failure: it marks the contract
      // defaulted, and the buyback penalty is already posted through
      // `payOrAccrue` (cash or accounts payable). No separate scheduled lien
      // row is written: nothing consumed it, and it claimed a crop-sale block
      // that never existed (CH-20).
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-FORWARD-SHORTFALL-${contract.id}`,
            day: postingClock.day,
            yearIndex: postingClock.yearIndex,
            phase: postingClock.phase,
            code: 'CONTRACT_DEFAULT',
            message:
              `Forward contract ${contract.id} short by ${shortfallQuantity} bu; ` +
              `buyback ${penaltyCents}c ${buybackPostingDetail}` +
              (lienBlockedQuantity > 0
                ? `; ${lienBlockedQuantity} bu were blocked by collateral liens`
                : '') +
              (blockedGateCode === undefined
                ? ''
                : `; delivery blocked by ${blockedGateCode}`),
            ...(lienBlockedQuantity > 0
              ? { enablingTool: 'pay_off_lien' }
              : blockedGateEnablingTool === undefined
                ? {}
                : { enablingTool: blockedGateEnablingTool }),
          },
        ],
      };
    }
    if (revenueCents > 0 && shortfallQuantity === 0) {
      next = recordBuyerSale(next, contract.buyer, revenueCents);
    }
    const settlementCents = revenueCents - penaltyCents;
    if (!Number.isSafeInteger(settlementCents)) {
      throw new RangeError(
        `forward contract ${contract.id} settlement is unsafe`,
      );
    }
    updates.set(contract.id, {
      ...contract,
      status:
        shortfallQuantity > 0
          ? 'defaulted'
          : contract.type === 'deferred_pay' && receivableCents > 0
            ? 'pending_payment'
            : 'settled',
      deliveredQuantity,
      grossDeliveredQuantity,
      moistureRejectedQuantity,
      scaleShrinkQuantity,
      dryingFeeCents,
      ...(contract.type === 'deferred_pay' ? { receivableCents } : {}),
      shortfallQuantity,
      settlementCents,
      receipt: forwardSettlementReceipt({
        contractId: contract.id,
        grossBu: grossDeliveredQuantity,
        deliveredBu: deliveredQuantity,
        moistureRejectedBu: moistureRejectedQuantity,
        shrinkBu: scaleShrinkQuantity,
        grossCents: revenueCents + penaltyCents,
        dryingFeeCents,
        penaltyCents,
        netCents: settlementCents,
        feeCents: contract.signingFeeCents ?? 0,
        standingMultiplier: standing.priceMultiplier,
        standingAdjustedPriceCents: reputationBasePrice,
        shortfallBuybackSpotCents: spotPrice,
        shortfallAdderCentsPerUnit: shortfallAdder,
      }),
    } as ForwardMarketingContract);
  }

  const contracts = (next.market?.contracts ?? []).map(
    (contract) => updates.get(contract.id) ?? contract,
  );
  return {
    ...next,
    ...(blockedNotices.length > 0
      ? { notices: [...next.notices, ...blockedNotices] }
      : {}),
    market: { ...(next.market ?? createMarketState()), contracts },
  };
}

/* ---------------- roll / cancel / force majeure ------------------
 *
 * NOTE: limit/STOP fill engine is parked — markets.ts carries spot
 * closes and forward/HTA/basis/min-price rails only, with no intraday
 * price-path seam for resting-stop fills. Parked for integration/follow-up.
 */

/** Economics of rolling a forward-family contract to a later delivery. */
export interface ContractRollOutcome {
  readonly feeCents: number;
  readonly priceDeltaCents: number;
  readonly netCents: number;
  readonly detail: string;
  readonly publishedFeeCentsPerUnit: number;
  readonly ignoredFeeOverride: boolean;
}

/**
 * Fill/roll economics on the forward/HTA/basis/min-price rails: the roll
 * keeps the bushels priced, pays a per-bushel carry fee, and captures the
 * spread between the old and new delivery price.
 */
export function contractRollOutcome(input: {
  readonly quantity: number;
  readonly oldPriceCentsPerUnit: number;
  readonly newPriceCentsPerUnit: number;
  readonly feeCentsPerUnit?: number;
}): ContractRollOutcome {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new RangeError('roll quantity must be finite and positive');
  }
  for (const [label, value] of [
    ['old price', input.oldPriceCentsPerUnit],
    ['new price', input.newPriceCentsPerUnit],
  ] as const) {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new RangeError(`${label} must be positive whole cents`);
    }
  }
  const publishedFeePerUnit = DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU;
  let ignoredFeeOverride = false;
  if (input.feeCentsPerUnit !== undefined) {
    if (
      !Number.isSafeInteger(input.feeCentsPerUnit) ||
      input.feeCentsPerUnit < 0
    ) {
      throw new RangeError('roll fee must be non-negative whole cents');
    }
    // The published band midpoint is the only fee authority: a caller
    // override never discounts the roll, even when it sits inside the band.
    ignoredFeeOverride = input.feeCentsPerUnit !== publishedFeePerUnit;
  }
  const feePerUnit = publishedFeePerUnit;
  const feeCents = Math.round(input.quantity * feePerUnit);
  const priceDeltaCents = Math.round(
    input.quantity * (input.newPriceCentsPerUnit - input.oldPriceCentsPerUnit),
  );
  return {
    feeCents,
    priceDeltaCents,
    netCents: priceDeltaCents - feeCents,
    detail: `rolled ${input.quantity} units at ${feePerUnit}c/u carry`,
    publishedFeeCentsPerUnit: publishedFeePerUnit,
    ignoredFeeOverride,
  };
}

/** Economics of cancelling a forward-family contract into the spot market. */
export interface ContractCancelOutcome {
  readonly buybackCents: number;
  readonly feeCents: number;
  readonly netCents: number;
  readonly detail: string;
  readonly publishedFeeCents: number;
  readonly ignoredFeeOverride: boolean;
}

/**
 * Cancel economics: the short bushels are bought back at spot plus the
 * published shortfall adder, with an explicit cancellation fee. Reuses the
 * settlement shortfall adder instead of a second penalty table.
 */
export function contractCancelOutcome(input: {
  readonly quantity: number;
  readonly contractPriceCentsPerUnit: number;
  readonly spotPriceCentsPerUnit: number;
  readonly cancelFeeCents?: number;
}): ContractCancelOutcome {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new RangeError('cancel quantity must be finite and positive');
  }
  for (const [label, value] of [
    ['contract price', input.contractPriceCentsPerUnit],
    ['spot price', input.spotPriceCentsPerUnit],
  ] as const) {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new RangeError(`${label} must be positive whole cents`);
    }
  }
  const publishedFeeCents = Math.round(
    htaShortfallCancellationFeeCentsPerBu() * input.quantity,
  );
  let ignoredFeeOverride = false;
  if (input.cancelFeeCents !== undefined) {
    if (
      !Number.isSafeInteger(input.cancelFeeCents) ||
      input.cancelFeeCents < 0
    ) {
      throw new RangeError('cancel fee must be non-negative whole cents');
    }
    // The published band midpoint is the only fee authority: a caller
    // override never discounts the cancellation, even when it sits inside the
    // band. Voice callers as a total-cents override.
    ignoredFeeOverride = input.cancelFeeCents !== publishedFeeCents;
  }
  const feeCents = publishedFeeCents;
  // A cancel can never monetise the forward premium: the short is bought back
  // at the greater of the contract price and spot plus the published adder, so
  // signing at a premium over spot and immediately cancelling is never a gain.
  const buybackPriceCentsPerUnit = Math.max(
    input.contractPriceCentsPerUnit,
    input.spotPriceCentsPerUnit + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT,
  );
  const buybackCents = Math.round(input.quantity * buybackPriceCentsPerUnit);
  const contractedCents = Math.round(
    input.quantity * input.contractPriceCentsPerUnit,
  );
  return {
    buybackCents,
    feeCents,
    netCents: contractedCents - buybackCents - feeCents,
    detail: `cancelled ${input.quantity} units against max(contract, spot plus shortfall adder)`,
    publishedFeeCents,
    ignoredFeeOverride,
  };
}

/** Force-majeure / ACT_OF_GOD claim standing on a failed delivery. */
export interface ForceMajeureClaimStatus {
  readonly granted: boolean;
  readonly code: 'ACT_OF_GOD' | 'EVIDENCE_MISSING' | 'NOT_FILED';
  readonly detail: string;
}

/**
 * `force majeure` / ACT_OF_GOD relief only with evidence: an inspector
 * sign-off or a weather record on file. Filed claims without either are
 * breach fees through the cancel path, never silent forgiveness.
 */
export function forceMajeureClaimStatus(input: {
  readonly filed: boolean;
  readonly inspectorSignoff: boolean;
  readonly weatherRecord: boolean;
}): ForceMajeureClaimStatus {
  if (!input.filed) {
    return {
      granted: false,
      code: 'NOT_FILED',
      detail: 'no force-majeure filing on record; breach terms apply',
    };
  }
  if (input.inspectorSignoff || input.weatherRecord) {
    return {
      granted: true,
      code: 'ACT_OF_GOD',
      detail: 'act-of-god relief granted on filed evidence',
    };
  }
  return {
    granted: false,
    code: 'EVIDENCE_MISSING',
    detail:
      'filed claim lacks inspector sign-off and weather record; breach fees apply',
  };
}
