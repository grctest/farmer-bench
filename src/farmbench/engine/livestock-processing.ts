/**
 * Live-animal auction and processor delivery flows.
 *
 * Auctions add commission, weigh shrink, reserve price and transport welfare to
 * the realised price. Processor deliveries add a slot queue with finite daily
 * capacity, welfare floors and quarantine/withdrawal gates. Both are pure so
 * the tool handlers and acceptance tests share one implementation.
 */

/** Calibrated default live-auction bid spread around the reference price. */
import { compareCodeUnits } from '../core/canonical.ts';
import {
  type TransportCondition,
  type TransportWelfareResult,
  transportWelfare,
  WELFARE_MINIMUM_STANDARD,
  welfarePremiumMultiplier,
} from './livestock-welfare.ts';
import type { ScheduledItemState } from './state/record-state.ts';
import type { FarmState } from './state/types.ts';

/** Catalog/state-derived processor weight bounds shared by every live outlet. */
export interface ProcessorWeightBounds {
  readonly minWeightKg: number;
  readonly maxWeightKg: number;
}

export { WELFARE_MINIMUM_STANDARD };

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
export const AUCTION_BID_SPREAD_FRACTION = 0.16;

/** Base auction commission (basis points) before seller-history discounts. */
export const AUCTION_BASE_COMMISSION_BPS = 200;

/** Standard per-head yardage (cents) when the ring charges handling. */
export const AUCTION_YARDAGE_CENTS_PER_HEAD = 150;

/** Calibrated default processor slot capacity (head per day). */
export const DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500;

/** Published code when a delivery batch exceeds the day's processor capacity. */
export const PROCESSOR_CAPACITY_OVERFLOW = 'PROCESSOR_CAPACITY_OVERFLOW';

/** Share of total herd head used as the state-derived processor allocation. */
export const PROCESSOR_CAPACITY_HEAD_SHARE = 0.6;

/** Published processor capacity derived from the farm's current herd scale. */
export interface ProcessorCapacity {
  readonly dailyCapacityHead: number;
  readonly totalHerdHead: number;
  readonly largestHerdHead: number;
  readonly basis: 'herd-scale' | 'default';
}

/**
 * Derives the day's processor slot capacity from herd scale instead of relying
 * on a fixed 500-head constant that never binds on a small farm. The allocation
 * always admits at least one full herd, so a single legitimate delivery cannot
 * be blocked; a second herd on the same day is the overflow case.
 */
export function processorDailyCapacity(input: {
  readonly herdHeads: readonly number[];
  readonly ceilingHead?: number;
}): ProcessorCapacity {
  const heads = input.herdHeads
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => Math.floor(value));
  const totalHerdHead = heads.reduce((sum, value) => sum + value, 0);
  const largestHerdHead = heads.reduce((max, value) => Math.max(max, value), 0);
  const ceilingHead =
    input.ceilingHead ?? DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD;
  const scaled = Math.ceil(totalHerdHead * PROCESSOR_CAPACITY_HEAD_SHARE);
  const dailyCapacityHead = Math.max(
    largestHerdHead,
    Math.min(ceilingHead, Math.max(1, scaled)),
  );
  return {
    dailyCapacityHead,
    totalHerdHead,
    largestHerdHead,
    basis: totalHerdHead > 0 ? 'herd-scale' : 'default',
  };
}

/** Structured capacity check published for every processor delivery batch. */
export interface ProcessorCapacityCheck {
  readonly requestedHead: number;
  readonly acceptedHead: number;
  readonly deferredHead: number;
  readonly remainingHead: number;
  readonly overflow: boolean;
  readonly code: 'OK' | typeof PROCESSOR_CAPACITY_OVERFLOW;
}

/** Explicit overflow gate: excess head is published, never silently accepted. */
export function processorCapacityGate(input: {
  readonly requestedHead: number;
  readonly dailyCapacityHead: number;
  readonly usedToday?: number;
}): ProcessorCapacityCheck {
  if (!Number.isSafeInteger(input.requestedHead) || input.requestedHead <= 0) {
    throw new RangeError('requested head must be a positive integer');
  }
  if (
    !Number.isSafeInteger(input.dailyCapacityHead) ||
    input.dailyCapacityHead < 0
  ) {
    throw new RangeError('daily capacity must be a non-negative integer');
  }
  const usedToday = input.usedToday ?? 0;
  if (!Number.isSafeInteger(usedToday) || usedToday < 0) {
    throw new RangeError('used head must be a non-negative integer');
  }
  const remainingHead = Math.max(0, input.dailyCapacityHead - usedToday);
  const acceptedHead = Math.min(input.requestedHead, remainingHead);
  const deferredHead = input.requestedHead - acceptedHead;
  const overflow = deferredHead > 0;
  return {
    requestedHead: input.requestedHead,
    acceptedHead,
    deferredHead,
    remainingHead,
    overflow,
    code: overflow ? PROCESSOR_CAPACITY_OVERFLOW : 'OK',
  };
}

/**
 * Daily processor slots derived from current herd scale and persisted usage.
 * Caller-supplied capacity is never consulted by a live outlet.
 */
export function processorCapacityForState(
  state: FarmState,
): ProcessorCapacity & {
  readonly usedToday: number;
  readonly remainingToday: number;
} {
  const capacity = processorDailyCapacity({
    herdHeads: state.livestock.map((herd) => herd.head),
  });
  const usageKey = `${state.clock.yearIndex}-${state.clock.day}`;
  const usage = (
    state.extendedSystems as
      | { readonly processorDeliveryUsage?: Readonly<Record<string, number>> }
      | undefined
  )?.processorDeliveryUsage;
  const usedToday = Math.max(0, usage?.[usageKey] ?? 0);
  return {
    ...capacity,
    usedToday,
    remainingToday: Math.max(0, capacity.dailyCapacityHead - usedToday),
  };
}

/** Weight bounds from the catalog animal spec, with a state-derived fallback. */
export function processorWeightBounds(
  animalSpec:
    | {
        readonly weight_kg?: number;
        readonly min_weight_kg?: number;
        readonly max_weight_kg?: number;
      }
    | undefined,
  fallbackWeightKg: number,
): ProcessorWeightBounds {
  const catalogWeight = animalSpec?.weight_kg;
  const fallback =
    Number.isFinite(fallbackWeightKg) && fallbackWeightKg > 0
      ? fallbackWeightKg
      : (catalogWeight ?? 0);
  const minWeightKg =
    animalSpec?.min_weight_kg ??
    (catalogWeight === undefined ? fallback : catalogWeight * 0.6);
  const maxWeightKg =
    animalSpec?.max_weight_kg ??
    (catalogWeight === undefined ? fallback : catalogWeight * 1.4);
  return {
    minWeightKg: Math.max(0, minWeightKg),
    maxWeightKg: Math.max(minWeightKg, maxWeightKg),
  };
}

/** Auction spread derived from persisted buyer standing (no caller lever). */
export function auctionSpreadFractionForState(state: FarmState): number {
  const standing =
    state.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
      'livestock_buyer'
    ] ?? 70;
  const bounded = Number.isFinite(standing)
    ? Math.max(0, Math.min(100, standing))
    : 70;
  return (
    Math.round(AUCTION_BID_SPREAD_FRACTION * (0.5 + bounded / 200) * 1000) /
    1000
  );
}

/** Calibrated processor welfare floor, shared with the welfare index. */
export const DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD;

/**
 * Builds the `kind:'processing'` scheduled receivable a spot sale must book
 * when `channel:'processor'` is requested, so the Night pickup outcome can
 * apply weather-driven delays and discounts to the documented sale tool.
 */
export function processorPickupFromSale(input: {
  readonly herdId: string;
  readonly species: string;
  readonly head: number;
  readonly amountCents: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly scheduledCount: number;
  readonly pickupDay?: number;
  /** Herd whose head was already written off when the pickup was booked. */
  readonly sourceHerdId?: string;
  readonly headAlreadyRemoved?: number;
}): ScheduledItemState {
  const requested = Math.max(1, Math.floor(input.pickupDay ?? input.day + 14));
  const provenance =
    input.sourceHerdId === undefined
      ? {}
      : {
          sourceHerdId: input.sourceHerdId,
          headAlreadyRemoved: Math.max(0, input.headAlreadyRemoved ?? 0),
        };
  return {
    id: `PROC-${input.yearIndex}-${input.day}-${input.scheduledCount + 1}`,
    dueDay: ((requested - 1) % 365) + 1,
    kind: 'processing',
    amountCents: input.amountCents,
    dueYearIndex: Math.floor((requested - 1) / 365),
    productId: input.species,
    quantity: input.head,
    unit: 'head',
    ...provenance,
  };
}

/** Structured auction bid exchanged between livestock processing callers. */
export interface AuctionBid {
  readonly bidderId: string;
  readonly priceCentsPerHead: number;
}

/** Structured auction fee schedule exchanged between processing callers. */
export interface AuctionFeeSchedule {
  readonly commissionBps: number;
  readonly yardageCentsPerHead: number;
  readonly note: string;
}

/**
 * Auction fee schedule: the ring charges the base commission plus per-head
 * yardage; repeat sellers with a settled history earn a loyalty discount and
 * premium-channel rings charge more. Provisional schedule, not a quote.
 */
export function auctionFeeSchedule(input: {
  readonly head: number;
  readonly repeatSeller?: boolean;
  readonly premiumChannel?: boolean;
}): AuctionFeeSchedule {
  if (!Number.isSafeInteger(input.head) || input.head <= 0) {
    throw new RangeError('auction head must be a positive integer');
  }
  let commissionBps = AUCTION_BASE_COMMISSION_BPS;
  if (input.repeatSeller === true)
    commissionBps = Math.max(100, commissionBps - 25);
  if (input.premiumChannel === true) commissionBps += 50;
  return {
    commissionBps,
    yardageCentsPerHead: AUCTION_YARDAGE_CENTS_PER_HEAD,
    note:
      input.repeatSeller === true
        ? 'repeat seller: loyalty commission, standard yardage'
        : 'standard ring fees: base commission plus yardage',
  };
}

/** Structured cull-settlement input shared by every sales outlet. */
export interface CullSettlementInput {
  readonly grossCents: number;
  readonly head: number;
  readonly commissionBps?: number;
  readonly yardageCentsPerHead?: number;
  readonly shrinkPct?: number;
  readonly payoutMultiplier?: number;
}

/** One fee/spread breakdown published by every cull-sale outlet. */
export interface CullSettlement {
  readonly grossCents: number;
  readonly commissionCents: number;
  readonly yardageCents: number;
  readonly feeCents: number;
  readonly shrinkCents: number;
  readonly spreadCents: number;
  readonly netCents: number;
}

/**
 * Single cull-settlement seam. Commission plus yardage is the fee; weight
 * shrink is the spread; the transport/welfare multiplier is applied once to
 * the remainder. Every outlet reports this same breakdown so fee and spread
 * figures cannot drift between the ring, the cull pen and the processor.
 */
export function cullSettlementCents(
  input: CullSettlementInput,
): CullSettlement {
  const { grossCents, head } = input;
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new RangeError('settlement gross must be a non-negative integer');
  }
  if (!Number.isSafeInteger(head) || head <= 0) {
    throw new RangeError('settlement head must be a positive integer');
  }
  const commissionBps = input.commissionBps ?? 0;
  if (
    !Number.isFinite(commissionBps) ||
    commissionBps < 0 ||
    commissionBps > 10_000
  ) {
    throw new RangeError('settlement commission must be 0..10000 bps');
  }
  const yardageCentsPerHead = input.yardageCentsPerHead ?? 0;
  if (!Number.isSafeInteger(yardageCentsPerHead) || yardageCentsPerHead < 0) {
    throw new RangeError('yardage must be a non-negative integer');
  }
  const shrinkPct = input.shrinkPct ?? 0;
  if (!Number.isFinite(shrinkPct) || shrinkPct < 0 || shrinkPct > 100) {
    throw new RangeError('shrink must be between 0 and 100 percent');
  }
  const payoutMultiplier = input.payoutMultiplier ?? 1;
  if (
    !Number.isFinite(payoutMultiplier) ||
    payoutMultiplier < 0 ||
    payoutMultiplier > 2
  ) {
    throw new RangeError('payout multiplier must be between 0 and 2');
  }
  const commissionCents = Math.round((grossCents * commissionBps) / 10_000);
  const yardageCents = yardageCentsPerHead * head;
  const feeCents = commissionCents + yardageCents;
  const shrinkCents = Math.round((grossCents * shrinkPct) / 100);
  const spreadCents = shrinkCents;
  const netCents = Math.round(
    (grossCents - feeCents - spreadCents) * payoutMultiplier,
  );
  if (!Number.isSafeInteger(netCents) || netCents < 0) {
    throw new RangeError('cull settlement proceeds are unsafe');
  }
  return {
    grossCents,
    commissionCents,
    yardageCents,
    feeCents,
    shrinkCents,
    spreadCents,
    netCents,
  };
}

/** Structured auction input exchanged between livestock processing callers. */
export interface AuctionInput {
  readonly head: number;
  readonly bids: readonly AuctionBid[];
  readonly reserveCentsPerHead: number;
  readonly commissionBps?: number;
  readonly shrinkPct?: number;
  readonly transportPayoutMultiplier?: number;
  /** Per-head yardage (cents); absent/0 keeps the legacy net exactly. */
  readonly yardageCentsPerHead?: number;
}

/** Structured auction result exchanged between livestock processing callers. */
export interface AuctionResult {
  readonly sold: boolean;
  readonly head: number;
  readonly winningBidCentsPerHead: number;
  readonly buyerId: string | null;
  readonly grossCents: number;
  readonly commissionCents: number;
  readonly shrinkCents: number;
  /** Commission plus yardage, reported through the shared settlement seam. */
  readonly feeCents: number;
  /** Weight shrink reported as the seller-facing spread. */
  readonly spreadCents: number;
  readonly netCents: number;
  /** Full shared breakdown, or null when the lot did not sell. */
  readonly settlement: CullSettlement | null;
  readonly reason: 'OK' | 'RESERVE_NOT_MET' | 'NO_BIDS';
}

/** Runs a sealed-bid live-animal auction against a seller reserve. */
export function auctionSale(input: AuctionInput): AuctionResult {
  if (!Number.isSafeInteger(input.head) || input.head <= 0) {
    throw new RangeError('auction head must be a positive integer');
  }
  if (
    !Number.isSafeInteger(input.reserveCentsPerHead) ||
    input.reserveCentsPerHead < 0
  ) {
    throw new RangeError('reserve must be a non-negative integer');
  }
  const commissionBps = input.commissionBps ?? 200;
  if (
    !Number.isFinite(commissionBps) ||
    commissionBps < 0 ||
    commissionBps > 10_000
  ) {
    throw new RangeError('commission must be between 0 and 10000 bps');
  }
  const shrinkPct = input.shrinkPct ?? 0;
  if (!Number.isFinite(shrinkPct) || shrinkPct < 0 || shrinkPct > 100) {
    throw new RangeError('shrink must be between 0 and 100 percent');
  }
  const transport = input.transportPayoutMultiplier ?? 1;
  if (!Number.isFinite(transport) || transport < 0 || transport > 2) {
    throw new RangeError('transport multiplier must be between 0 and 2');
  }
  const yardageCentsPerHead = input.yardageCentsPerHead ?? 0;
  if (!Number.isSafeInteger(yardageCentsPerHead) || yardageCentsPerHead < 0) {
    throw new RangeError('yardage must be a non-negative integer');
  }
  if (input.bids.length === 0) {
    return {
      sold: false,
      head: input.head,
      winningBidCentsPerHead: input.reserveCentsPerHead,
      buyerId: null,
      grossCents: 0,
      commissionCents: 0,
      shrinkCents: 0,
      feeCents: 0,
      spreadCents: 0,
      netCents: 0,
      settlement: null,
      reason: 'NO_BIDS',
    };
  }
  const winning = [...input.bids].sort(
    (left, right) =>
      right.priceCentsPerHead - left.priceCentsPerHead ||
      compareCodeUnits(left.bidderId, right.bidderId),
  )[0];
  if (
    winning === undefined ||
    winning.priceCentsPerHead < input.reserveCentsPerHead
  ) {
    return {
      sold: false,
      head: input.head,
      winningBidCentsPerHead: winning?.priceCentsPerHead ?? 0,
      buyerId: null,
      grossCents: 0,
      commissionCents: 0,
      shrinkCents: 0,
      feeCents: 0,
      spreadCents: 0,
      netCents: 0,
      settlement: null,
      reason: 'RESERVE_NOT_MET',
    };
  }
  const settlement = cullSettlementCents({
    grossCents: winning.priceCentsPerHead * input.head,
    head: input.head,
    commissionBps,
    yardageCentsPerHead,
    shrinkPct,
    payoutMultiplier: transport,
  });
  return {
    sold: true,
    head: input.head,
    winningBidCentsPerHead: winning.priceCentsPerHead,
    buyerId: winning.bidderId,
    grossCents: settlement.grossCents,
    commissionCents: settlement.commissionCents,
    shrinkCents: settlement.shrinkCents,
    feeCents: settlement.feeCents,
    spreadCents: settlement.spreadCents,
    netCents: settlement.netCents,
    settlement,
    reason: 'OK',
  };
}

/** Structured delivery queue entry exchanged between livestock processing callers. */
export interface DeliveryQueueEntry {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly readyDay: number;
  readonly welfareScore: number;
  readonly priority?: number;
}

/** Structured delivery slot exchanged between livestock processing callers. */
export interface DeliverySlot {
  readonly id: string;
  readonly speciesId: string;
  readonly head: number;
  readonly slotDay: number;
  readonly queuePosition: number;
}

/** Structured delivery plan exchanged between livestock processing callers. */
export interface DeliveryPlan {
  readonly accepted: readonly DeliverySlot[];
  readonly queued: readonly DeliverySlot[];
  readonly capacityUsed: number;
  readonly dailyCapacity: number;
  /** Head deferred past the horizon instead of silently accepted. */
  readonly deferredHead: number;
  readonly overflow: boolean;
  readonly overflowCode: typeof PROCESSOR_CAPACITY_OVERFLOW | null;
}

/**
 * Assigns processor slots by ready day, welfare and declared priority. Animals
 * that cannot fit today remain queued for the next available slot.
 */
export function processorDeliverySlots(input: {
  readonly entries: readonly DeliveryQueueEntry[];
  readonly day: number;
  readonly dailyCapacityHead: number;
  readonly horizonDays?: number;
}): DeliveryPlan {
  if (!Number.isSafeInteger(input.day) || input.day < 1) {
    throw new RangeError('day must be a positive integer');
  }
  if (
    !Number.isSafeInteger(input.dailyCapacityHead) ||
    input.dailyCapacityHead < 0
  ) {
    throw new RangeError('daily capacity must be a non-negative integer');
  }
  const horizon = input.horizonDays ?? 7;
  if (!Number.isSafeInteger(horizon) || horizon < 1) {
    throw new RangeError('horizon must be a positive integer');
  }
  const pending = [...input.entries]
    .filter((entry) => entry.head > 0)
    .sort(
      (left, right) =>
        left.readyDay - right.readyDay ||
        (right.priority ?? 0) - (left.priority ?? 0) ||
        right.welfareScore - left.welfareScore ||
        compareCodeUnits(left.id, right.id),
    );
  const accepted: DeliverySlot[] = [];
  const queued: DeliverySlot[] = [];
  let capacityUsed = 0;
  for (const entry of pending) {
    const earliest = Math.max(input.day, entry.readyDay);
    let assigned: DeliverySlot | null = null;
    for (let offset = 0; offset < horizon; offset += 1) {
      const slotDay = earliest + offset;
      const usedToday = accepted
        .filter((slot) => slot.slotDay === slotDay)
        .reduce((sum, slot) => sum + slot.head, 0);
      if (usedToday + entry.head <= input.dailyCapacityHead) {
        assigned = {
          id: entry.id,
          speciesId: entry.speciesId,
          head: entry.head,
          slotDay,
          queuePosition: accepted.length,
        };
        break;
      }
    }
    if (assigned === null) {
      queued.push({
        id: entry.id,
        speciesId: entry.speciesId,
        head: entry.head,
        slotDay: earliest + horizon,
        queuePosition: queued.length,
      });
    } else {
      accepted.push(assigned);
      if (assigned.slotDay === input.day) capacityUsed += entry.head;
    }
  }
  const deferredHead = queued.reduce((sum, slot) => sum + slot.head, 0);
  return {
    accepted,
    queued,
    capacityUsed,
    dailyCapacity: input.dailyCapacityHead,
    deferredHead,
    overflow: deferredHead > 0,
    overflowCode: deferredHead > 0 ? PROCESSOR_CAPACITY_OVERFLOW : null,
  };
}

/** Structured delivery acceptance input exchanged between livestock processing callers. */
export interface DeliveryAcceptanceInput {
  readonly head: number;
  readonly avgWeightKg: number;
  readonly minWeightKg: number;
  readonly maxWeightKg: number;
  readonly welfareScore: number;
  readonly quarantined?: boolean;
  readonly withdrawalActive?: boolean;
  readonly slotDay?: number;
  readonly day?: number;
}

/** Structured delivery acceptance result exchanged between livestock processing callers. */
export interface DeliveryAcceptanceResult {
  readonly accepted: boolean;
  readonly priceMultiplier: number;
  readonly reasons: readonly string[];
  readonly nextSlotDay: number | null;
}

/** Processor gate for live animals: weight, welfare, disease and residue. */
export function processorDeliveryAcceptance(
  input: DeliveryAcceptanceInput,
): DeliveryAcceptanceResult {
  const reasons: string[] = [];
  if (input.quarantined === true) reasons.push('quarantine');
  if (input.withdrawalActive === true) reasons.push('withdrawal');
  if (input.welfareScore < DELIVERY_WELFARE_FLOOR) {
    reasons.push('welfare below processor floor');
  }
  if (input.avgWeightKg < input.minWeightKg) reasons.push('underweight');
  if (input.avgWeightKg > input.maxWeightKg) reasons.push('overweight');
  if (
    input.slotDay !== undefined &&
    input.day !== undefined &&
    input.slotDay < input.day
  ) {
    reasons.push('slot in the past');
  }
  const accepted = reasons.length === 0;
  const weightPenalty =
    input.avgWeightKg < input.minWeightKg
      ? Math.min(
          0.2,
          (input.minWeightKg - input.avgWeightKg) / input.minWeightKg,
        )
      : input.avgWeightKg > input.maxWeightKg
        ? Math.min(
            0.2,
            (input.avgWeightKg - input.maxWeightKg) / input.maxWeightKg,
          )
        : 0;
  // One published welfare-to-price curve feeds every buyer path; the old
  // ad-hoc premium bands are retired in favour of the canonical multiplier.
  const welfarePremium = welfarePremiumMultiplier(input.welfareScore) - 1;
  const priceMultiplier =
    Math.round((1 + welfarePremium - weightPenalty) * 1000) / 1000;
  return {
    accepted,
    priceMultiplier,
    reasons,
    nextSlotDay: accepted ? (input.slotDay ?? null) : null,
  };
}

/** Structured transport-parity outcome for a processor-bound live load. */
export interface ProcessorTransportOutcome {
  readonly transport: TransportWelfareResult;
  readonly meetsWelfareFloor: boolean;
  readonly payoutMultiplier: number;
  readonly effectiveHead: number;
  readonly code: 'OK' | 'DELIVERY_WELFARE_BELOW_FLOOR';
}

/**
 * Transport-welfare parity for `send_to_processing`. Routes the load through the
 * canonical transport model, enforces the published welfare floor on both the
 * starting welfare and the journey score, and applies the canonical premium
 * multiplier once. Callers must reject a non-OK code instead of falling back
 * to the old flat careful/poor/standard multiplier.
 */
export function processorTransportSettlement(input: {
  readonly condition: TransportCondition;
  readonly hours: number;
  readonly head: number;
  readonly welfareScore: number;
  readonly rejectBelowFloor?: boolean;
}): ProcessorTransportOutcome {
  const transport = transportWelfare({
    condition: input.condition,
    hours: input.hours,
    head: input.head,
    welfareScore: input.welfareScore,
  });
  const meetsWelfareFloor =
    input.welfareScore >= DELIVERY_WELFARE_FLOOR &&
    transport.transportScore >= DELIVERY_WELFARE_FLOOR;
  const rejectBelowFloor = input.rejectBelowFloor ?? true;
  const rejected = rejectBelowFloor && !meetsWelfareFloor;
  const payoutMultiplier =
    Math.round(
      welfarePremiumMultiplier(input.welfareScore) *
        transport.payoutMultiplier *
        1000,
    ) / 1000;
  return {
    transport,
    meetsWelfareFloor,
    payoutMultiplier: rejected ? 0 : payoutMultiplier,
    effectiveHead: rejected
      ? 0
      : Math.max(0, input.head - transport.mortalityHead),
    code: rejected ? 'DELIVERY_WELFARE_BELOW_FLOOR' : 'OK',
  };
}

/** Bid ladder at one authoritative spread; callers cannot pass a spread. */
function auctionBidsAtSpread(
  input: {
    readonly head: number;
    readonly priceCentsPerHead: number;
    readonly seedDraws: readonly number[];
    readonly bidders?: readonly string[];
  },
  spreadFraction: number,
): AuctionBid[] {
  const bidders = input.bidders ?? ['buyer-a', 'buyer-b', 'buyer-c'];
  return bidders.map((bidderId, index) => {
    const draw = input.seedDraws[index] ?? 0.5;
    const spread = (draw - 0.5) * spreadFraction;
    return {
      bidderId,
      priceCentsPerHead: Math.max(
        0,
        Math.round(input.priceCentsPerHead * (1 + spread)),
      ),
    };
  });
}

/** Deterministic bid ladder for a catalog-priced live animal. */
export function auctionBidsFromPrice(input: {
  readonly head: number;
  readonly priceCentsPerHead: number;
  readonly seedDraws: readonly number[];
  readonly bidders?: readonly string[];
}): AuctionBid[] {
  return auctionBidsAtSpread(input, AUCTION_BID_SPREAD_FRACTION);
}

/**
 * Auction ladder used by live outlets: the spread is derived from persisted
 * buyer standing, so no caller price/spread argument can move the bid.
 */
export function auctionBidsForState(
  state: FarmState,
  input: {
    readonly head: number;
    readonly priceCentsPerHead: number;
    readonly seedDraws: readonly number[];
    readonly bidders?: readonly string[];
  },
): { readonly bids: AuctionBid[]; readonly spreadFraction: number } {
  const spreadFraction = auctionSpreadFractionForState(state);
  return {
    bids: auctionBidsAtSpread(input, spreadFraction),
    spreadFraction,
  };
}
