/** Creates and settles crop marketing contracts with delivery and quality terms. */
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { SimClock } from './clock.ts';
import { elevatorDryingFeeCents, elevatorScaleShrink } from './elevator.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { qualityAdjustedPriceCents } from './market-sale-paths.ts';
import {
  type ContractDeliverySlot,
  createMarketState,
  type ForwardMarketingContract,
  type ForwardMarketingContractType,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from './markets.ts';
import { recordDefaultReputation } from './reputation.ts';
import type { FarmState } from './state/types.ts';
import { forwardDefaultOutcome } from './transaction-friction.ts';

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

/** Records an accepted forward contract and reserves the committed crop quantity. */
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
  const spotPrice =
    marketPrice(market, marketCropId) || input.basePriceCentsPerUnit;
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
  let priceCentsPerUnit: number;
  try {
    priceCentsPerUnit =
      type === 'forward'
        ? forwardOfferPriceCents(spotPrice)
        : type === 'min_price' && input.floorPriceCentsPerUnit !== undefined
          ? input.floorPriceCentsPerUnit
          : type === 'min_price'
            ? forwardOfferPriceCents(spotPrice)
            : spotPrice;
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { message: (error as Error).message },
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
    // Floor premium due at signing; the floor itself settles at delivery.
    const feeCents = Math.max(
      1,
      Math.round(
        (input.quantity * priceCentsPerUnit * MIN_PRICE_FEE_BPS) / 10_000,
      ),
    );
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
      `Min-price floor fee`,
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

  const id = `FWD-${state.clock.yearIndex}-${state.clock.day}-${String(
    (market.contracts?.length ?? 0) + 1,
  ).padStart(4, '0')}`;
  const contract: ForwardMarketingContract = {
    id,
    type,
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
    ...(type === 'basis' && input.basisCentsPerUnit !== undefined
      ? { basisCentsPerUnit: input.basisCentsPerUnit }
      : {}),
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
  return {
    state: { ...next, market: { ...market, contracts } },
    code: 'OK',
    data: contract,
  };
}

/**
 * Locks the delivery-day reference price on an HTA contract. Unpriced HTAs
 * settle at the delivery-day spot; pricing early removes the upside.
 */
export function priceHtaContract(
  state: FarmState,
  contractId: string,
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
  if (contract === undefined || contract.type !== 'hta') {
    return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
  }
  if (contract.status !== 'open') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { contractId, status: contract.status },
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
  const priced: ForwardMarketingContract = {
    ...contract,
    priceCentsPerUnit: spot,
    htaPriced: true,
  };
  return {
    state: {
      ...state,
      market: {
        ...market,
        contracts: (market.contracts ?? []).map((candidate, candidateIndex) =>
          candidateIndex === index ? priced : candidate,
        ),
      },
    },
    code: 'OK',
    data: priced,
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
      // Buyer-side default mirror of the seller path: the receivable takes
      // the published haircut, the buyer takes a standing hit and is
      // blacklisted (appealable through appeal_contract_default), and a loss
      // notice is filed. No lien lock is invented here (follow-up).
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
            phase: postingClock.phase,
            code: 'BUYER_DEFAULT',
            message: `Buyer ${contract.buyer} defaulted on ${contract.id}; receivable haircut ${haircutCents}c`,
          },
        ],
      };
      next = recordDefaultReputation(next, contract.buyer, haircutCents);
    }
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
  for (const contract of dueContracts) {
    // HTA/basis/min-price settle against the delivery-day reference: unpriced
    // HTA floats with spot, basis adds the agreed spread, min-price takes the
    // better of its floor and spot. Priced HTAs keep their locked price.
    const deliverySpot =
      marketPrice(
        next.market ?? createMarketState(),
        marketCrop(contract.cropId),
      ) || contract.priceCentsPerUnit;
    const effectiveType = contract.type ?? 'forward';
    const effectiveBasePrice =
      effectiveType === 'hta' && !contract.htaPriced
        ? deliverySpot
        : effectiveType === 'basis'
          ? deliverySpot + (contract.basisCentsPerUnit ?? 0)
          : effectiveType === 'min_price'
            ? Math.max(contract.priceCentsPerUnit, deliverySpot)
            : contract.priceCentsPerUnit;
    let remaining = contract.quantity;
    let deliveredQuantity = 0;
    let grossDeliveredQuantity = 0;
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
      const shrinkRate =
        handlingProfile?.elevator_shrink_pct_per_moisture_point;
      const shrinkPctPerPoint =
        shrinkRate === null || shrinkRate === undefined
          ? null
          : (shrinkRate.min + shrinkRate.max) / 2;
      let quantity = Math.min(remaining, lot.quantity);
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
          lot.quantity,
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
        effectiveBasePrice,
        lot.grade ?? 'US No. 1',
      );
      const sale = sellSpotLot(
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
      );
      next = sale.state;
      deliveredQuantity += sale.paidQuantity;
      grossDeliveredQuantity += quantity;
      scaleShrinkQuantity += sale.scaleShrinkQuantity;
      dryingFeeCents += sale.dryingFeeCents;
      remaining = Math.max(0, contract.quantity - deliveredQuantity);
      revenueCents += sale.revenueCents;
      if (contract.type === 'deferred_pay') {
        receivableCents += sale.revenueCents;
      }
    }

    const remainingQuantity = Math.max(
      0,
      contract.quantity - deliveredQuantity,
    );
    const shortfallQuantity = remainingQuantity <= 1e-8 ? 0 : remainingQuantity;
    if (shortfallQuantity === 0) deliveredQuantity = contract.quantity;
    const spotPrice =
      marketPrice(
        next.market ?? createMarketState(),
        marketCrop(contract.cropId),
      ) || contract.priceCentsPerUnit;
    const buybackPrice = spotPrice + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT;
    const penaltyCents = Math.round(shortfallQuantity * buybackPrice);
    if (!Number.isSafeInteger(penaltyCents)) {
      throw new RangeError(`forward contract ${contract.id} penalty is unsafe`);
    }
    if (penaltyCents > 0) {
      const ledger = postLedgerEntry(
        next.ledger,
        postingClock,
        `Forward contract shortfall: ${contract.id} (later sales liened to ${contract.buyer}; no lock mechanism — ledger memo only)`,
        [
          {
            accountId: 'marketing',
            direction: 'debit',
            amountCents: penaltyCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: penaltyCents,
          },
        ],
      );
      next = {
        ...next,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        ledger,
      };
    }
    if (shortfallQuantity > 0) {
      // Contract default now leaves a counterparty memory as well as the
      // monetary shortfall: standing falls, sales are liened in spirit and
      // the buyer stops offering new contracts until an appeal succeeds.
      const defaultOutcome = forwardDefaultOutcome({
        quantityBu: shortfallQuantity,
        contractedPriceCents: contract.priceCentsPerUnit,
        spotPriceCents: spotPrice,
        penaltyPct: 0.05,
      });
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
              [contract.buyer]: Math.max(
                0,
                currentStanding - defaultOutcome.standingHit,
              ),
            },
          },
        },
      };
      next = recordDefaultReputation(
        next,
        contract.buyer,
        defaultOutcome.netLossCents,
      );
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
      scaleShrinkQuantity,
      dryingFeeCents,
      ...(contract.type === 'deferred_pay' ? { receivableCents } : {}),
      shortfallQuantity,
      settlementCents,
    });
  }

  const contracts = (next.market?.contracts ?? []).map(
    (contract) => updates.get(contract.id) ?? contract,
  );
  return {
    ...next,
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
  const feePerUnit = input.feeCentsPerUnit ?? 5;
  if (!Number.isSafeInteger(feePerUnit) || feePerUnit < 0) {
    throw new RangeError('roll fee must be non-negative whole cents');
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
  };
}

/** Economics of cancelling a forward-family contract into the spot market. */
export interface ContractCancelOutcome {
  readonly buybackCents: number;
  readonly feeCents: number;
  readonly netCents: number;
  readonly detail: string;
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
  const feeCents = input.cancelFeeCents ?? 0;
  if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
    throw new RangeError('cancel fee must be non-negative whole cents');
  }
  const buybackCents = Math.round(
    input.quantity *
      (input.spotPriceCentsPerUnit + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT),
  );
  const contractedCents = Math.round(
    input.quantity * input.contractPriceCentsPerUnit,
  );
  return {
    buybackCents,
    feeCents,
    netCents: contractedCents - buybackCents - feeCents,
    detail: `cancelled ${input.quantity} units against spot plus shortfall adder`,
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
