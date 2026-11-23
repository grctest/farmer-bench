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
  WELFARE_MINIMUM_STANDARD,
  welfarePremiumMultiplier,
} from './livestock-welfare.ts';
import type { ScheduledItemState } from './state/record-state.ts';

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
export const AUCTION_BID_SPREAD_FRACTION = 0.16;

/** Base auction commission (basis points) before seller-history discounts. */
export const AUCTION_BASE_COMMISSION_BPS = 200;

/** Standard per-head yardage (cents) when the ring charges handling. */
export const AUCTION_YARDAGE_CENTS_PER_HEAD = 150;

/** Calibrated default processor slot capacity (head per day). */
export const DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500;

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
}): ScheduledItemState {
  const requested = Math.max(1, Math.floor(input.pickupDay ?? input.day + 14));
  return {
    id: `PROC-${input.yearIndex}-${input.day}-${input.scheduledCount + 1}`,
    dueDay: ((requested - 1) % 365) + 1,
    kind: 'processing',
    amountCents: input.amountCents,
    dueYearIndex: Math.floor((requested - 1) / 365),
    productId: input.species,
    quantity: input.head,
    unit: 'head',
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
  readonly netCents: number;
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
      netCents: 0,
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
      netCents: 0,
      reason: 'RESERVE_NOT_MET',
    };
  }
  const grossCents = winning.priceCentsPerHead * input.head;
  const commissionCents = Math.round((grossCents * commissionBps) / 10_000);
  const shrinkCents = Math.round((grossCents * shrinkPct) / 100);
  const yardageCents = yardageCentsPerHead * input.head;
  const netCents = Math.round(
    (grossCents - commissionCents - shrinkCents - yardageCents) * transport,
  );
  if (!Number.isSafeInteger(netCents) || netCents < 0) {
    throw new RangeError('auction proceeds are unsafe');
  }
  return {
    sold: true,
    head: input.head,
    winningBidCentsPerHead: winning.priceCentsPerHead,
    buyerId: winning.bidderId,
    grossCents,
    commissionCents,
    shrinkCents,
    netCents,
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
  return {
    accepted,
    queued,
    capacityUsed,
    dailyCapacity: input.dailyCapacityHead,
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

/** Deterministic bid ladder for a catalog-priced live animal. */
export function auctionBidsFromPrice(input: {
  readonly head: number;
  readonly priceCentsPerHead: number;
  readonly seedDraws: readonly number[];
  readonly bidders?: readonly string[];
  /** Bid spread around the reference price (defaults to the ring spread). */
  readonly spreadFraction?: number;
}): AuctionBid[] {
  const bidders = input.bidders ?? ['buyer-a', 'buyer-b', 'buyer-c'];
  const spreadFraction = input.spreadFraction ?? AUCTION_BID_SPREAD_FRACTION;
  if (!Number.isFinite(spreadFraction) || spreadFraction < 0) {
    throw new RangeError('bid spread must be finite and non-negative');
  }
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
