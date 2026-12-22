/** Creates and settles crop marketing contracts with delivery and quality terms. */

/** Calibrated HTA roll fee band midpoint, offered when the caller omits a fee. */
export const DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu();

import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import { errorMessage, ToolInputError } from '../core/errors.ts';
import { toScaledInteger } from '../core/units.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from './buyer-standing.ts';
import {
  basisLockFeeCentsPerBu,
  CONTRACT_FEE_BANDS,
  FORWARD_TERM_BANDS,
  htaLockFeeCentsPerBu,
  htaRollFeeCentsPerBu,
  htaShortfallCancellationFeeCentsPerBu,
  minimumPricePremiumCentsPerBu,
  minimumPriceServiceFeeCentsPerBu,
} from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import { elevatorDryingFeeCents, elevatorScaleShrink } from './elevator.ts';
import { accountBalanceCents, payOrAccrue, postLedgerEntry } from './ledger.ts';
import { lienSaleGuard } from './lender.ts';
import { adviceHtaDecision } from './market-advice.ts';
import {
  cropShareReservedQuantity,
  haulReservedQuantity,
  qualityAdjustedPriceCents,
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
    },
    {
      kind: 'minimum_price_service',
      label: 'Minimum-price service fee',
      centsPerBu: minimumPriceServiceFeeCentsPerBu(),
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
}): ForwardSettlementReceipt {
  return { ...input, feeBands: contractFeeBandMenu() };
}

// @lat: [[marketing-channels#Marketing channels#Forward contracts and collections]]
/** Shared forward premium bps constant used across marketing contracts calculations. */
export const FORWARD_PREMIUM_BPS = 450;
/** Shared forward shortfall penalty cents per unit constant used across marketing contracts calculations. */
export const FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15;

/** Fee for a minimum-price contract floor, in basis points of notional. Provisional. */
export const MIN_PRICE_FEE_BPS = 150;

/**
 * Share of a deferred-pay receivable lost when the buyer defaults instead of
 * the seller. The haircut mirrors the seller-default path (standing hit,
 * blacklist, appeal through appeal_contract_default); the farm is paid the
 * remainder and the receivable is closed.
 */
export const BUYER_DEFAULT_HAIRCUT_PCT = 0.5;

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

/** Reputation points restored when a contract-default appeal is granted. */
export const APPEAL_REPUTATION_RESTORATION_POINTS = 30;

/**
 * An appeal needs both a stated evidence argument and corroborating evidence
 * on state: a recorded buyer-default marker, a safety-inspection sign-off, or
 * a filed force-majeure weather record. An argument alone cannot reverse a
 * default, and a seeded draw never decides the outcome.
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
  return (
    (buyerDefaultMarker && !selfAuthoredShortfall) ||
    applications.some((entry) => entry.startsWith('safety_inspection_done:')) ||
    state.notices.some((notice) => notice.code === 'SAFETY_INSPECTION_DONE') ||
    (state.forceMajeure?.filed === true &&
      state.forceMajeure.zeroTicks >= state.forceMajeure.windowTicks)
  );
}

/**
 * Restores the priced reputation hit recorded on a default and clears one
 * default counter, so a granted appeal reconciles standing and reputation.
 */
export function restoreDefaultReputation(
  state: FarmState,
  counterpartyId: string,
  clock = state.clock,
): FarmState {
  // Restore only a default that was actually recorded: an appeal must not
  // raise reputation for a counterparty with no default on its record.
  const record = state.reputation?.counterparties[counterpartyId];
  if (record === undefined || record.defaults <= 0) return state;
  const restored = adjustReputation(
    state,
    counterpartyId,
    APPEAL_REPUTATION_RESTORATION_POINTS,
    'contract appeal granted',
    clock,
  );
  const restoredRecord = restored.reputation?.counterparties[counterpartyId];
  if (restoredRecord === undefined) return restored;
  return {
    ...restored,
    reputation: {
      counterparties: {
        ...(restored.reputation?.counterparties ?? {}),
        [counterpartyId]: {
          ...restoredRecord,
          defaults: restoredRecord.defaults - 1,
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
  const recorded = { filed: true, zeroTicks, windowTicks };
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

  const blacklistedBuyers =
    state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [];
  if (blacklistedBuyers.includes(input.buyer.trim())) {
    return {
      state,
      code: 'BUYER_BLACKLISTED',
      data: {
        buyer: input.buyer.trim(),
        reason: 'buyer stopped offering contracts after a default',
        appealTool: 'appeal_contract_default',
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
  let priceCentsPerUnit: number;
  let boundedBasisCentsPerUnit = input.basisCentsPerUnit;
  try {
    const offerPriceCents = forwardOfferPriceCents(spotPrice);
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
  let next = state;
  if (type === 'min_price') {
    // Floor premium due at signing; the floor itself settles at delivery. The
    // calibrated premium/service sum is capped by the published 150 bps fee.
    const perUnitFeeCents = Math.min(
      minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu(),
      (priceCentsPerUnit * MIN_PRICE_FEE_BPS) / 10_000,
    );
    const feeCents = Math.max(1, Math.round(input.quantity * perUnitFeeCents));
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
  if (type === 'basis') {
    // The published basis-lock fee is charged once per contract, after the id
    // exists so the ledger once-key is contract-scoped.
    basisFeeCents = Math.round(input.quantity * basisLockFeeCentsPerBu());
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
  return {
    state: { ...finalBase, market: { ...market, contracts } },
    code: 'OK',
    data: {
      ...contract,
      type,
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
  const priced: ForwardMarketingContract = {
    ...contract,
    priceCentsPerUnit: lockedPrice,
    htaPriced: true,
  };
  // The published HTA lock fee is a real cost of locking the basis, charged
  // once per contract (the already-priced guard above is the one-shot gate and
  // the ledger once-key makes a replay idempotent).
  const lockFeeCents = Math.round(contract.quantity * htaLockFeeCentsPerBu());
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
        ? { ...priced, signalRef, appliedValue: decision.appliedValue, lockFeeCents }
        : { ...priced, lockFeeCents },
  };
}

/** Pays forward contracts whose settlement date has arrived. */
export function settleDueForwardContracts(
  state: FarmState,
  postingClock: SimClock,
  grainHandling?: GrainHandlingCatalog,
): FarmState {
  if (state.market?.contracts === undefined) {
    return state;
  }
  let next = state;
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
    const buyerDefaults = (next.programsState?.applications ?? []).includes(
      buyerDefaultKey(contract.id),
    );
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
      // Collection delay writes off the haircut half at the published recovery rate (0 by default); a positive recovery books as a delayed collection.
      const collectionId = `COLLECT-${contract.id}`;
      const alreadyBooked = next.scheduled.some(
        (item) => item.id === collectionId,
      );
      const collectionDay =
        (contract.paymentDay ?? postingClock.day) +
        BUYER_DEFAULT_COLLECTION_DELAY_DAYS;
      const recoverableCents = Math.round(
        haircutCents * BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
      );
      const collectionBooking =
        recoverableCents > 0 && !alreadyBooked
          ? [
              {
                id: collectionId,
                dueDay:
                  collectionDay > 365 ? collectionDay - 365 : collectionDay,
                dueYearIndex:
                  (contract.paymentYearIndex ?? postingClock.yearIndex) +
                  (collectionDay > 365 ? 1 : 0),
                kind: 'collection',
                amountCents: recoverableCents,
                productId: contract.buyer,
                quantity: contract.quantity,
                unit: contract.unit,
              },
            ]
          : [];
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
          ...(collectionBooking.length > 0
            ? [
                {
                  id: `NOTICE-COLLECTION-PENDING-${contract.id}`,
                  day: postingClock.day,
                  yearIndex: postingClock.yearIndex,
                  phase: postingClock.phase,
                  code: 'COLLECTION_PENDING',
                  message: `Collection of ${recoverableCents}c from ${contract.buyer} due in ${BUYER_DEFAULT_COLLECTION_DELAY_DAYS} days (${collectionId})`,
                },
              ]
            : []),
          ...(haircutCents > 0 && collectionBooking.length === 0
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
        ...(collectionBooking.length > 0
          ? {
              scheduled: [
                ...next.scheduled,
                ...collectionBooking.map((item) => ({
                  ...item,
                  kind: 'collection' as const,
                })),
              ],
            }
          : {}),
      };
      next = recordDefaultReputation(next, contract.buyer, haircutCents);
    }
  }
  next = settleDueCollections(next, postingClock);
  const relievedDue = (next.market?.contracts ?? []).filter(
    (contract) =>
      (contract.status as string) === 'relieved' &&
      (contract.deliveryYearIndex < postingClock.yearIndex ||
        (contract.deliveryYearIndex === postingClock.yearIndex &&
          contract.deliveryDay <= postingClock.day)),
  );
  for (const contract of relievedDue) {
    const reconciliationCents = forceMajeureReconciliationCents(
      Math.max(0, contract.quantity - (contract.deliveredQuantity ?? 0)),
    );
    const ledger = postLedgerEntry(
      next.ledger,
      postingClock,
      `Force-majeure reconciliation: ${contract.id}`,
      [
        {
          accountId: 'marketing',
          direction: 'debit',
          amountCents: reconciliationCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: reconciliationCents,
        },
      ],
      `FORCE-MAJEURE-RECON:${contract.id}`,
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
          message: `${contract.id}: ${reconciliationCents}c relief reconciliation posted to cash`,
        },
      ],
      market: {
        ...(next.market ?? createMarketState()),
        contracts: (next.market?.contracts ?? []).map((candidate) =>
          candidate.id === contract.id
            ? ({
                ...candidate,
                status: 'settled',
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
    for (const lot of next.inventory) {
      if (
        remaining <= 0 ||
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
      if (
        elevatorEligible &&
        typeof moisturePct === 'number' &&
        typeof severeGate === 'number' &&
        moisturePct > severeGate
      ) {
        continue;
      }
      // Contract moisture-spec rejections are excused: the buyer refused those
      // bushels at the agreed gate, so they are not an undelivered promise.
      // Severe elevator safety rejects keep their existing shortfall behaviour.
      if (
        typeof moisturePct === 'number' &&
        typeof contract.maxMoisturePct === 'number' &&
        moisturePct > contract.maxMoisturePct
      ) {
        moistureRejectedQuantity += lot.quantity;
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
        const oneBushelSettlement = elevatorScaleShrink(
          1,
          moisturePct,
          dryingGate,
          shrinkPctPerPoint,
        );
        quantity = Math.min(
          availableQuantity,
          remaining / oneBushelSettlement.paidQuantityBu,
        );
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
      const priceCentsPerUnit = qualityAdjustedPriceCents(
        reputationBasePrice,
        lot.grade ?? 'US No. 1',
      );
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
      remaining = Math.max(0, contract.quantity - grossDeliveredQuantity);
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
    if (penaltyCents > 0) {
      // Cash covers what it can; the remainder is carried as a payable so a
      // buyback cannot drive cash arbitrarily negative.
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
              `buyback ${penaltyCents}c posted to payable ${buybackPayableId}` +
              (lienBlockedQuantity > 0
                ? `; ${lienBlockedQuantity} bu were blocked by collateral liens`
                : ''),
            ...(lienBlockedQuantity > 0
              ? { enablingTool: 'pay_off_lien' }
              : {}),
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
  const rollBand = CONTRACT_FEE_BANDS.htaRoll;
  const publishedFeePerUnit = DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU;
  let feePerUnit = publishedFeePerUnit;
  let ignoredFeeOverride = false;
  if (input.feeCentsPerUnit !== undefined) {
    if (
      !Number.isSafeInteger(input.feeCentsPerUnit) ||
      input.feeCentsPerUnit < 0
    ) {
      throw new RangeError('roll fee must be non-negative whole cents');
    }
    if (
      input.feeCentsPerUnit >= rollBand.minCentsPerBu &&
      input.feeCentsPerUnit <= rollBand.maxCentsPerBu
    ) {
      feePerUnit = input.feeCentsPerUnit;
    } else {
      ignoredFeeOverride = true;
    }
  }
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
  const cancelBand = CONTRACT_FEE_BANDS.htaShortfallCancellation;
  const publishedFeeCents = Math.round(
    htaShortfallCancellationFeeCentsPerBu() * input.quantity,
  );
  let feeCents = publishedFeeCents;
  let ignoredFeeOverride = false;
  if (input.cancelFeeCents !== undefined) {
    if (
      !Number.isSafeInteger(input.cancelFeeCents) ||
      input.cancelFeeCents < 0
    ) {
      throw new RangeError('cancel fee must be non-negative whole cents');
    }
    const bandLow = Math.round(cancelBand.minCentsPerBu * input.quantity);
    const bandHigh = Math.round(cancelBand.maxCentsPerBu * input.quantity);
    if (input.cancelFeeCents >= bandLow && input.cancelFeeCents <= bandHigh) {
      feeCents = input.cancelFeeCents;
    } else {
      ignoredFeeOverride = true;
    }
  }
  // A cancel can never monetise the forward premium: the short is bought back
  // at the greater of the contract price and spot plus the published adder, so
  // signing at a premium over spot and immediately cancelling is never a gain.
  const buybackPriceCentsPerUnit = Math.max(
    input.contractPriceCentsPerUnit,
    input.spotPriceCentsPerUnit + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT,
  );
  const buybackCents = Math.round(
    input.quantity * buybackPriceCentsPerUnit,
  );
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
