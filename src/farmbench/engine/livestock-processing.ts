/**
 * Live-animal auction and processor delivery flows. Auctions add commission,
 * weigh shrink, reserve price and transport welfare to the realised price;
 * processor deliveries add a slot queue with finite daily capacity, welfare
 * floors and quarantine/withdrawal gates. Both are pure and shared.
 */

/** Calibrated default live-auction bid spread around the reference price. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { kilogramsToPounds } from '../core/units.ts';
import { CULL_PRODUCT_BY_SPECIES } from './animal-enterprises.ts';
import { buyerStandingBlock, getBuyerStanding } from './buyer-standing.ts';
import { herdCullProductId } from './calibrated-livestock.ts';
import {
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from './livestock-breeding.ts';
import { cullClassForHerd } from './livestock-cohorts.ts';
import {
  SWINE_OVERWEIGHT_GRADE_SHARE,
  WELFARE_MINIMUM_STANDARD,
} from './livestock-constants.ts';
import { geneticsBookValueAdjustment } from './livestock-genetics.ts';
import {
  feedConversionAtWeight,
  resolvedHerdWeightKg,
  SPECIES_GROWTH_CURVES,
} from './livestock-growth.ts';
import {
  COHORT_MARKET_WEIGHT_KG,
  isClinicallySick,
} from './livestock-health.ts';
import { herdLamenessScoreForState } from './livestock-husbandry.ts';
import { evaluateRation } from './livestock-ration.ts';
import { conditionScoreFromHealth } from './livestock-reserves.ts';
import {
  herdWelfare,
  procedureSaleMultiplier,
  type TransportCondition,
  type TransportWelfareResult,
  transportWelfare,
  WELFARE_PREMIUM_FLOOR,
  welfarePremiumMultiplier,
} from './livestock-welfare.ts';
import { gradeMultiplier } from './market-sale-paths.ts';
import { processorReputationKey } from './reputation.ts';
import type { GeneticsRecordState } from './state/advanced-systems-state.ts';
import type { ScheduledItemState } from './state/record-state.ts';
import type { FarmState, HerdState } from './state/types.ts';

/** Catalog/state-derived processor weight bounds shared by every live outlet. */
export interface ProcessorWeightBounds {
  readonly minWeightKg: number;
  readonly maxWeightKg: number;
}

export { WELFARE_MINIMUM_STANDARD };

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
export const AUCTION_BID_SPREAD_FRACTION = 0.16;

/**
 * Published carcass dressing shares by species. One animal has one carcass
 * value: the processing-lot mint, the processor payout and the live cull quote
 * all convert live weight through this table instead of inventing a basis.
 */
export const MEAT_DRESSING_SHARE: Readonly<Record<string, number>> = {
  broiler: 0.72,
  layer: 0.7,
  feedlot: 0.62,
  swine: 0.74,
  sheep: 0.5,
  dairy_cow: 0.55,
  beef_cow_calf: 0.6,
};

/**
 * Catalog product a species settles against on the processor carcass basis.
 * Shared with the observation quote so a pre-sale read prices the same product
 * `send_to_processing` will actually pay for.
 */
export const PROCESSOR_MEAT_PRODUCT_BY_SPECIES: Readonly<
  Record<string, string>
> = {
  feedlot: 'graded-carcass',
  swine: 'pork',
  broiler: 'meat-chicken',
  sheep: 'lamb',
};

/** Processed meat product id for a species, or undefined for a cull outlet. */
export function processorMeatProductId(speciesId: string): string | undefined {
  return PROCESSOR_MEAT_PRODUCT_BY_SPECIES[speciesId];
}

/** Dressed carcass pounds from live kilograms; non-meat species keep live weight. */
export function carcassWeightLb(
  speciesId: string | undefined,
  liveWeightKg: number,
  dressingShare?: number,
): number {
  if (!Number.isFinite(liveWeightKg) || liveWeightKg < 0) {
    throw new RangeError('live weight must be finite and non-negative');
  }
  const share =
    dressingShare ??
    (speciesId === undefined ? 1 : (MEAT_DRESSING_SHARE[speciesId] ?? 1));
  if (!Number.isFinite(share) || share <= 0 || share > 1) {
    throw new RangeError('dressing share must be within (0, 1]');
  }
  return kilogramsToPounds(liveWeightKg) * share;
}

/** Carcass share for one species, 1 when it is not a published meat species. */
export function dressingShareFor(speciesId: string): number {
  return MEAT_DRESSING_SHARE[speciesId] ?? 1;
}

/**
 * One carcass settlement for every per-pound meat outlet. Live kilograms are
 * converted through the species' published dressing share, priced at the
 * catalog quote per carcass pound and scaled by the canonical grade
 * multiplier. Purpose: `send_to_processing` and `processor_delivery` (and the
 * `process_livestock` mint, which uses the same arithmetic through
 * `livestockProductLotAmounts`) cannot settle the same animal on two bases.
 */
export function carcassLotCents(input: {
  readonly speciesId: string | undefined;
  readonly headCount: number;
  readonly avgWeightKg: number;
  readonly priceCentsPerLb: number;
  readonly grade?: string | null | undefined;
  readonly dressingShare?: number | undefined;
}): number | null {
  if (
    !Number.isSafeInteger(input.headCount) ||
    input.headCount <= 0 ||
    !Number.isSafeInteger(input.priceCentsPerLb) ||
    input.priceCentsPerLb <= 0 ||
    !Number.isFinite(input.avgWeightKg) ||
    input.avgWeightKg <= 0
  ) {
    return null;
  }
  const requestedShare = input.dressingShare;
  const share =
    typeof requestedShare === 'number' &&
    Number.isFinite(requestedShare) &&
    requestedShare > 0 &&
    requestedShare <= 1
      ? requestedShare
      : dressingShareFor(input.speciesId ?? '');
  const quantity = Math.round(
    input.headCount *
      carcassWeightLb(input.speciesId, input.avgWeightKg, share),
  );
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return null;
  const valueCents = Math.round(
    input.priceCentsPerLb * quantity * gradeMultiplier(input.grade),
  );
  return Number.isSafeInteger(valueCents) && valueCents > 0 ? valueCents : null;
}

/**
 * Published transport duration from the farm to the processor, in hours.
 * Purpose: a caller cannot improve or worsen transport welfare by attesting
 * its own duration; the one processor route is a fixed published assumption.
 */
export const TRANSPORT_HOURS_TO_PROCESSOR = 4;

/** Base auction commission (basis points) before seller-history discounts. */
export const AUCTION_BASE_COMMISSION_BPS = 200;

/** Standard per-head yardage (cents) when the ring charges handling. */
export const AUCTION_YARDAGE_CENTS_PER_HEAD = 150;

/**
 * Share of the auction book value a seller reserve must clear on the standard
 * (`book`) basis. One engine-owned fraction so the quote and the ring agree.
 */
export const AUCTION_RESERVE_FRACTION = 0.85;

/**
 * Reserve share on the `premium` basis. Sits above the top of the published
 * bid band (`1 + AUCTION_BID_SPREAD_FRACTION / 2`), so a premium reserve makes
 * a below-reserve outcome reachable without letting a caller name a price.
 */
export const AUCTION_PREMIUM_RESERVE_FRACTION = 1.12;

/** Live-animal weigh shrink at the ring, as a percentage of sale lot weight. */
export const AUCTION_SHRINK_PCT = 2.5;

/** Flat failed-sale fee (cents) posted once per herd-day when a lot misses reserve. */
export const AUCTION_FAILED_SALE_FEE_CENTS = 500;

/** Engine-bounded reserve basis a seller may choose without naming a price. */
export type AuctionReserveBasis = 'book' | 'premium';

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
  // An idle processor keeps its published default ceiling instead of
  // collapsing to a 1-head readout when the last herd leaves the farm.
  const dailyCapacityHead =
    totalHerdHead === 0
      ? ceilingHead
      : Math.max(largestHerdHead, Math.min(ceilingHead, Math.max(1, scaled)));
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

/** Head booked across every processor ledger key for one calendar day. */
export function processorLedgerHeadForDay(
  state: FarmState,
  yearIndex: number,
  day: number,
): { readonly head: number; readonly hasLedgerEntry: boolean } {
  const ledger = (
    state.extendedSystems as
      | { readonly processorSlotLedger?: Readonly<Record<string, number>> }
      | undefined
  )?.processorSlotLedger;
  if (ledger === undefined) return { head: 0, hasLedgerEntry: false };
  const suffix = `:${yearIndex}-${day}`;
  let head = 0;
  let hasLedgerEntry = false;
  for (const [key, value] of Object.entries(ledger)) {
    if (!key.endsWith(suffix)) continue;
    if (typeof value === 'number' && Number.isFinite(value)) {
      head += Math.max(0, Math.floor(value));
      hasLedgerEntry = true;
    }
  }
  return { head, hasLedgerEntry };
}

/**
 * Daily processor slots derived from current herd scale and persisted usage.
 * Caller-supplied capacity is never consulted by a live outlet. Usage prefers
 * the per-processor slot ledger and falls back to the legacy day-keyed usage
 * for bookings persisted before the ledger existed.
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
  const ledger = processorLedgerHeadForDay(
    state,
    state.clock.yearIndex,
    state.clock.day,
  );
  const legacy = (
    state.extendedSystems as
      | { readonly processorDeliveryUsage?: Readonly<Record<string, number>> }
      | undefined
  )?.processorDeliveryUsage;
  const usedToday = ledger.hasLedgerEntry
    ? ledger.head
    : Math.max(0, legacy?.[usageKey] ?? 0);
  // Capacity never reads below head already booked for the day: the herd the
  // booking was measured against has already left the farm.
  const dailyCapacityHead = Math.max(capacity.dailyCapacityHead, usedToday);
  return {
    ...capacity,
    dailyCapacityHead,
    usedToday,
    remainingToday: Math.max(0, dailyCapacityHead - usedToday),
  };
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Per-processor-per-day booked head, keyed by `processorSlotLedgerKey`. */
    readonly processorSlotLedger?: Readonly<Record<string, number>>;
  }
}

/** Fallback processor id when the catalog names no processor. */
export const DEFAULT_PROCESSOR_ID = 'processor';

/**
 * One authority for every processor-facing outlet: resolved processor id,
 * standing key, blacklist block, price/terms multipliers and settlement lag.
 * Purpose: `send_to_processing`, `sell_product` (channel processor) and
 * `manage_livestock processor_delivery` all price and gate through this, so no
 * outlet can accept a blacklisted processor or skip the standing multiplier.
 * Owner: livestock-processing. Sync: mirrors `processorReputationKey`.
 */
export interface ProcessorDeliveryTerms {
  readonly processorId: string;
  readonly standingKey: string;
  readonly standing: ReturnType<typeof getBuyerStanding>;
  readonly block: {
    readonly code: 'BUYER_SUSPENDED';
    readonly enablingTool: string;
  } | null;
  readonly priceMultiplier: number;
  readonly termsMultiplier: number;
  readonly settlementLagDays: number;
}

/**
 * The standing key a catalog processor declares. Purpose: the catalog
 * `reputation_key` is the published authority, so the tools no longer
 * re-derive it; an uncatalogued processor falls back to the naming scheme.
 */
export function catalogProcessorStandingKey(
  processors:
    | readonly { readonly id: string; readonly reputation_key?: string }[]
    | undefined,
  processorId: string,
): string {
  const entry = processors?.find((processor) => processor.id === processorId);
  return entry?.reputation_key ?? processorReputationKey(processorId);
}

/** Resolves the processor standing terms every processor outlet shares. */
export function resolveProcessorDeliveryTerms(
  state: FarmState,
  processorId?: string,
  catalogProcessors?: readonly {
    readonly id: string;
    readonly reputation_key?: string;
  }[],
): ProcessorDeliveryTerms {
  const id =
    typeof processorId === 'string' && processorId.length > 0
      ? processorId
      : DEFAULT_PROCESSOR_ID;
  const standingKey = catalogProcessorStandingKey(catalogProcessors, id);
  const standing = getBuyerStanding(state, standingKey);
  return {
    processorId: id,
    standingKey,
    standing,
    block: buyerStandingBlock(state, standingKey),
    priceMultiplier: standing.priceMultiplier,
    termsMultiplier: standing.termsMultiplier,
    settlementLagDays: Math.max(
      1,
      Math.round(PROCESSOR_PICKUP_DEFAULT_DAYS / standing.termsMultiplier),
    ),
  };
}

/**
 * Validates an optional caller `processorId` against the catalog. Unknown ids
 * return the stable `UNKNOWN_PROCESSOR` refusal so no head or ledger moves.
 */
export function resolveCatalogProcessorId(
  processorIds: readonly string[] | undefined,
  requested?: string,
): { readonly ok: true; readonly processorId: string } | {
  readonly ok: false;
  readonly requested: string;
} {
  const ids =
    processorIds !== undefined && processorIds.length > 0
      ? processorIds
      : [DEFAULT_PROCESSOR_ID];
  const requestedId =
    typeof requested === 'string' && requested.length > 0
      ? requested
      : undefined;
  if (requestedId === undefined) {
    return { ok: true, processorId: ids[0] ?? DEFAULT_PROCESSOR_ID };
  }
  if (!ids.includes(requestedId)) {
    return { ok: false, requested: requestedId };
  }
  return { ok: true, processorId: requestedId };
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Once-only settlement keys]]
/** Persisted slot-ledger key for one processor and calendar day. */
export function processorSlotLedgerKey(input: {
  readonly processorId: string;
  readonly yearIndex: number;
  readonly day: number;
}): string {
  return `${input.processorId}:${input.yearIndex}-${input.day}`;
}

/**
 * Booked head for one processor and day. Reads the per-processor ledger and
 * falls back to the legacy day-keyed usage for the default processor so
 * older bookings still bind capacity.
 */
export function processorBookedHead(
  state: FarmState,
  processorId: string,
  yearIndex: number,
  day: number,
): number {
  const ledger = state.extendedSystems as
    | {
        readonly processorSlotLedger?: Readonly<Record<string, number>>;
        readonly processorDeliveryUsage?: Readonly<Record<string, number>>;
      }
    | undefined;
  const keyed =
    ledger?.processorSlotLedger?.[
      processorSlotLedgerKey({ processorId, yearIndex, day })
    ];
  if (typeof keyed === 'number' && Number.isFinite(keyed)) {
    return Math.max(0, Math.floor(keyed));
  }
  if (processorId === DEFAULT_PROCESSOR_ID) {
    const legacy = ledger?.processorDeliveryUsage?.[`${yearIndex}-${day}`];
    if (typeof legacy === 'number' && Number.isFinite(legacy)) {
      return Math.max(0, Math.floor(legacy));
    }
  }
  return 0;
}

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables#Herd-state settlement: grades, slots and tank temperature]]
/** Published code when a slot booking would exceed the day's processor cap. */
export const PROCESSOR_SLOT_FULL = 'PROCESSOR_SLOT_FULL';

/** Discriminated result of booking head into a processor's day ledger. */
export type ProcessorSlotBooking =
  | { readonly ok: true; readonly ledger: Readonly<Record<string, number>> }
  | { readonly ok: false; readonly code: typeof PROCESSOR_SLOT_FULL };

/**
 * Books `head` into the per-processor-per-day slot ledger. Refuses with a
 * coded result when the booking would exceed the day's state-derived
 * capacity instead of silently summing past it; callers persist `ledger` on
 * `extendedSystems.processorSlotLedger` alongside the legacy day-keyed usage
 * so old readers keep binding.
 */
export function withProcessorSlotBooking(
  state: FarmState,
  processorId: string,
  yearIndex: number,
  day: number,
  head: number,
  dailyCapacityHead?: number,
): ProcessorSlotBooking {
  const booked = processorBookedHead(state, processorId, yearIndex, day);
  const safeHead = Number.isSafeInteger(head) && head > 0 ? head : 0;
  const capacity =
    dailyCapacityHead ??
    processorDailyCapacity({
      herdHeads: state.livestock.map((herd) => herd.head),
    }).dailyCapacityHead;
  if (booked + safeHead > capacity) {
    return { ok: false, code: PROCESSOR_SLOT_FULL };
  }
  return {
    ok: true,
    ledger: {
      ...((
        state.extendedSystems as
          | { readonly processorSlotLedger?: Readonly<Record<string, number>> }
          | undefined
      )?.processorSlotLedger ?? {}),
      [processorSlotLedgerKey({ processorId, yearIndex, day })]:
        booked + safeHead,
    },
  };
}

/**
 * Releases booked head from the per-processor-per-day slot ledger and the
 * legacy day-keyed usage after a pickup is cancelled, rescheduled or missed.
 * Keys with no prior booking are left untouched and counts clamp at zero, so a
 * cancel of a row booked before the slot ledger existed cannot go negative.
 */
export function releaseProcessorSlotBooking(
  state: FarmState,
  processorId: string,
  yearIndex: number,
  day: number,
  head: number,
): {
  readonly ledger: Readonly<Record<string, number>> | undefined;
  readonly usage: Readonly<Record<string, number>> | undefined;
} {
  const safeHead = Number.isSafeInteger(head) && head > 0 ? head : 0;
  const existingLedger = (
    state.extendedSystems as
      | { readonly processorSlotLedger?: Readonly<Record<string, number>> }
      | undefined
  )?.processorSlotLedger;
  const existingUsage = (
    state.extendedSystems as
      | { readonly processorDeliveryUsage?: Readonly<Record<string, number>> }
      | undefined
  )?.processorDeliveryUsage;
  if (safeHead === 0) {
    return { ledger: existingLedger, usage: existingUsage };
  }
  const bookingKey = processorSlotLedgerKey({ processorId, yearIndex, day });
  const usageKey = `${yearIndex}-${day}`;
  const hasLedgerKey = existingLedger?.[bookingKey] !== undefined;
  const hasUsageKey = existingUsage?.[usageKey] !== undefined;
  if (!hasLedgerKey && !hasUsageKey) {
    return { ledger: existingLedger, usage: existingUsage };
  }
  const current = processorBookedHead(state, processorId, yearIndex, day);
  const ledger = {
    ...(existingLedger ?? {}),
    [bookingKey]: Math.max(0, current - safeHead),
  };
  const usage =
    existingUsage === undefined || !hasUsageKey
      ? existingUsage
      : {
          ...existingUsage,
          [usageKey]: Math.max(0, (existingUsage[usageKey] ?? 0) - safeHead),
        };
  return { ledger, usage };
}

/**
 * Moves a day's booked head to another day in the processor slot ledger and
 * legacy usage map. The processor id is resolved from the ledger key suffix,
 * because the Night pickup-miss pass runs without catalog context. Used when a
 * missed pickup is automatically rescheduled to a later day so the old day's
 * reservation is released and the new day is reserved.
 */
export function moveProcessorSlotBookingForDay(
  state: FarmState,
  from: { readonly yearIndex: number; readonly day: number },
  to: { readonly yearIndex: number; readonly day: number },
  head: number,
): {
  readonly ledger: Readonly<Record<string, number>> | undefined;
  readonly usage: Readonly<Record<string, number>> | undefined;
} {
  const safeHead = Number.isSafeInteger(head) && head > 0 ? head : 0;
  const existingLedger = (
    state.extendedSystems as
      | { readonly processorSlotLedger?: Readonly<Record<string, number>> }
      | undefined
  )?.processorSlotLedger;
  const existingUsage = (
    state.extendedSystems as
      | { readonly processorDeliveryUsage?: Readonly<Record<string, number>> }
      | undefined
  )?.processorDeliveryUsage;
  if (safeHead === 0) {
    return { ledger: existingLedger, usage: existingUsage };
  }
  const fromSuffix = `:${from.yearIndex}-${from.day}`;
  let ledger = existingLedger;
  if (existingLedger !== undefined) {
    let remaining = safeHead;
    let next: Record<string, number> | undefined;
    for (const [key, value] of Object.entries(existingLedger)) {
      if (remaining <= 0) break;
      if (!key.endsWith(fromSuffix)) continue;
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      const moved = Math.min(Math.max(0, Math.floor(value)), remaining);
      if (moved <= 0) continue;
      next = next ?? { ...existingLedger };
      next[key] = value - moved;
      const prefix = key.slice(0, key.length - fromSuffix.length);
      const toKey = `${prefix}:${to.yearIndex}-${to.day}`;
      next[toKey] = (next[toKey] ?? 0) + moved;
      remaining -= moved;
    }
    if (next !== undefined) ledger = next;
  }
  const fromUsageKey = `${from.yearIndex}-${from.day}`;
  const toUsageKey = `${to.yearIndex}-${to.day}`;
  let usage = existingUsage;
  if (
    existingUsage !== undefined &&
    typeof existingUsage[fromUsageKey] === 'number'
  ) {
    const available = Math.max(0, Math.floor(existingUsage[fromUsageKey]));
    const moved = Math.min(available, safeHead);
    if (moved > 0) {
      usage = {
        ...existingUsage,
        [fromUsageKey]: available - moved,
        [toUsageKey]: (existingUsage[toUsageKey] ?? 0) + moved,
      };
    }
  }
  return { ledger, usage };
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
  marketWeightKg?: number,
): ProcessorWeightBounds {
  const catalogWeight = animalSpec?.weight_kg;
  // A catalog row without weight_kg must still have live bounds: use the
  // published market weight so early/late loads are rejected rather than
  // making min=max=current weight (which accepted every load).
  const basis =
    catalogWeight ??
    (Number.isFinite(marketWeightKg) && (marketWeightKg ?? 0) > 0
      ? (marketWeightKg ?? 0)
      : Number.isFinite(fallbackWeightKg) && fallbackWeightKg > 0
        ? fallbackWeightKg
        : 0);
  const minWeightKg = animalSpec?.min_weight_kg ?? basis * 0.6;
  const maxWeightKg = animalSpec?.max_weight_kg ?? basis * 1.4;
  return {
    minWeightKg: Math.max(0, minWeightKg),
    maxWeightKg: Math.max(minWeightKg, maxWeightKg),
  };
}

/** Beef carcass grade ladder emitted by the state-derived grading helper. */
export type BeefCarcassGrade = 'prime' | 'choice' | 'select' | 'standard';

const BEEF_GRADE_ORDER: Readonly<Record<BeefCarcassGrade, number>> = {
  standard: 0,
  select: 1,
  choice: 2,
  prime: 3,
};

/**
 * Derives a beef carcass grade from persisted pen state, never from a caller
 * label. Purpose: the graded-carcass outlet must pay a finished, well-fed,
 * healthy pen more than a grass-only or sick one. Owner: livestock processing;
 * Sync: the weight ladder uses the published feedlot market weight, the ration
 * uses SPECIES_RATIONS, and the returned labels must exist in GRADE_DISCOUNTS.
 */
export function beefCarcassGrade(input: {
  readonly avgWeightKg: number;
  readonly feedLotComponents?: readonly string[] | undefined;
  readonly healthPct?: number | undefined;
  readonly disease?: unknown;
}): BeefCarcassGrade {
  const marketWeightKg =
    SPECIES_GROWTH_CURVES['feedlot']?.marketWeightKg ?? 650;
  const weight = Number.isFinite(input.avgWeightKg)
    ? Math.max(0, input.avgWeightKg)
    : 0;
  const share = marketWeightKg > 0 ? weight / marketWeightKg : 0;
  const byWeight: BeefCarcassGrade =
    share >= 0.95
      ? 'prime'
      : share >= 0.85
        ? 'choice'
        : share >= 0.7
          ? 'select'
          : 'standard';
  const ration = evaluateRation('feedlot', input.feedLotComponents ?? []);
  const health = Number.isFinite(input.healthPct)
    ? Math.max(0, Math.min(100, input.healthPct ?? 0))
    : 100;
  const activeDisease = input.disease !== undefined && input.disease !== null;
  let ceiling: BeefCarcassGrade = 'prime';
  if (!ration.complete || health < 70 || activeDisease) {
    ceiling = 'standard';
  } else if (health < 85) {
    ceiling = 'select';
  }
  return BEEF_GRADE_ORDER[byWeight] <= BEEF_GRADE_ORDER[ceiling]
    ? byWeight
    : ceiling;
}

/** Beef grade for a persisted herd, shared by the processing outlets. */
export function beefCarcassGradeForHerd(herd: {
  readonly avgWeightKg?: number;
  readonly healthPct?: number | undefined;
  readonly disease?: unknown;
  readonly feedLot?: { readonly components?: readonly string[] } | undefined;
}): BeefCarcassGrade {
  return beefCarcassGrade({
    avgWeightKg: herd.avgWeightKg ?? 0,
    feedLotComponents: herd.feedLot?.components ?? [],
    healthPct: herd.healthPct,
    disease: herd.disease,
  });
}

/** Pork carcass grade ladder emitted by the state-derived grading helper. */
export type SwineCarcassGrade = 'A' | 'B' | 'C' | 'processing';

/**
 * Derives a pork carcass grade from persisted weight, condition, health and
 * quarantine, never from a caller label. Purpose: an out-of-condition or
 * sick pig is downgraded at both processing outlets instead of settling at
 * a flat 'A'. Owner: livestock processing; Sync: only emit grades present
 * in GRADE_DISCOUNTS.
 */
export function swineCarcassGrade(input: {
  readonly avgWeightKg: number;
  readonly conditionScore: number;
  readonly healthPct: number;
  readonly quarantined?: boolean;
}): SwineCarcassGrade {
  if (input.quarantined === true) return 'processing';
  const weight = Number.isFinite(input.avgWeightKg)
    ? Math.max(0, input.avgWeightKg)
    : 0;
  const condition = Number.isFinite(input.conditionScore)
    ? input.conditionScore
    : 3;
  const health = Number.isFinite(input.healthPct)
    ? Math.max(0, Math.min(100, input.healthPct))
    : 100;
  const marketWeightKg = COHORT_MARKET_WEIGHT_KG['swine'] ?? 0;
  let demerits = 0;
  if (condition < 2.5 || health < 85) demerits += 1;
  if (condition < 2 || health < 70 || weight <= 0) demerits += 1;
  if (marketWeightKg > 0 && weight < marketWeightKg * 0.8) demerits += 1;
  // An over-fed hog past 115% of market weight is a poorer carcass: the
  // late-sale penalty must reach the grade, not only the payout dock.
  if (
    marketWeightKg > 0 &&
    weight > marketWeightKg * SWINE_OVERWEIGHT_GRADE_SHARE
  )
    demerits += 1;
  return demerits >= 2 ? 'C' : demerits === 1 ? 'B' : 'A';
}

/**
 * Pork grade for a persisted herd, shared by the processing outlets. The
 * optional `avgWeightKg` is the outlet's resolved weight authority (weighed
 * herd, cohort mean, or published cull default) so the grade cannot read a
 * different live weight than the payout it prices.
 */
export function swineCarcassGradeForHerd(
  herd: HerdState,
  options?: { readonly avgWeightKg?: number },
): SwineCarcassGrade {
  const health = herd.healthPct ?? 100;
  return swineCarcassGrade({
    avgWeightKg:
      options?.avgWeightKg ??
      resolvedHerdWeightKg(herd) ??
      DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ??
      0,
    conditionScore: herd.conditionScore ?? conditionScoreFromHealth(health),
    healthPct: health,
    quarantined: herd.disease?.quarantined === true,
  });
}

/** Lamb/cull carcass grade ladder emitted by the sheep-specific helper. */
export type SheepCarcassGrade = 'A' | 'B' | 'C' | 'processing';

/**
 * Derives a sheep carcass grade from persisted condition, health, quarantine
 * and the state-derived cull class, never from a caller label. Purpose: a
 * lame ewe or thin cull grades below a prime animal at both outlets instead
 * of sharing the generic calf ladder. Owner: livestock processing; Sync:
 * only emit grades present in GRADE_DISCOUNTS.
 */
export function sheepCarcassGrade(input: {
  readonly avgWeightKg: number;
  readonly conditionScore: number;
  readonly healthPct: number;
  readonly quarantined?: boolean;
  readonly cullClass?: string;
}): SheepCarcassGrade {
  if (input.quarantined === true) return 'processing';
  const weight = Number.isFinite(input.avgWeightKg)
    ? Math.max(0, input.avgWeightKg)
    : 0;
  const condition = Number.isFinite(input.conditionScore)
    ? input.conditionScore
    : 3;
  const health = Number.isFinite(input.healthPct)
    ? Math.max(0, Math.min(100, input.healthPct))
    : 100;
  let demerits = 0;
  if (condition < 2.5 || health < 80) demerits += 1;
  if (condition < 2 || health < 70 || weight <= 0) demerits += 1;
  if (input.cullClass === 'lame_ewe') demerits += 1;
  return demerits >= 2 ? 'C' : demerits === 1 ? 'B' : 'A';
}

/** Sheep grade for a persisted herd, shared by the processing outlets. */
export function sheepCarcassGradeForHerd(
  herd: HerdState,
  options?: { readonly lamenessScore?: number },
): SheepCarcassGrade {
  const health = herd.healthPct ?? 100;
  return sheepCarcassGrade({
    avgWeightKg: herd.avgWeightKg ?? 0,
    conditionScore: herd.conditionScore ?? conditionScoreFromHealth(health),
    healthPct: health,
    quarantined: herd.disease?.quarantined === true,
    cullClass: cullClassForHerd(herd, {
      ...(options?.lamenessScore === undefined
        ? {}
        : { lamenessScore: options.lamenessScore }),
    }).cullClass,
  });
}

/** Bounded late-sale discount share applied when the sale gate flags feed waste. */
export const PROCESSOR_LATE_SALE_DISCOUNT_SHARE = 0.05;

/**
 * Applies the bounded late-sale discount to a settled payout (integer cents).
 * A batch held past its market window wasted feed; both outlets price the
 * same haircut and publish it on the receipt.
 */
export function applyLateSaleDiscountCents(
  payoutCents: number,
  lateSaleFeedWaste: boolean,
): { readonly netCents: number; readonly discountCents: number } {
  if (lateSaleFeedWaste !== true) {
    return { netCents: payoutCents, discountCents: 0 };
  }
  const base = Number.isSafeInteger(payoutCents) ? Math.max(0, payoutCents) : 0;
  const discountCents = Math.round(base * PROCESSOR_LATE_SALE_DISCOUNT_SHARE);
  return {
    netCents: Math.max(0, base - discountCents),
    discountCents,
  };
}

/** Auction spread derived from persisted buyer standing (no caller lever). */
export function auctionSpreadFractionForState(state: FarmState): number {
  // Read the one buyer-standing authority so past auction sales (which write
  // the `livestock_buyer` reputation) and delivery standing move the ladder.
  const standing = getBuyerStanding(state, 'livestock_buyer').score;
  const bounded = Number.isFinite(standing)
    ? Math.max(0, Math.min(100, standing))
    : 50;
  return (
    Math.round(AUCTION_BID_SPREAD_FRACTION * (0.5 + bounded / 200) * 1000) /
    1000
  );
}

/** Calibrated processor welfare floor, shared with the welfare index. */
export const DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD;

/** Default days between booking and a processor pickup (within the forecast window). */
export const PROCESSOR_PICKUP_DEFAULT_DAYS = 7;

// @lat: [[tool-plumbing#Tool plumbing#Livestock sales and processing]]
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
  /** Unit of `head` when the pickup carries a non-head product quantity. */
  readonly unit?: string;
  /** Sold product lot identity so a cancel can restore the inventory lot. */
  readonly soldProductId?: string;
  /** Inventory unit restored on cancellation. */
  readonly inventoryUnit?: string;
  /** Inventory book value restored on cancellation. */
  readonly inventoryBookValueCents?: number;
  /** Herd whose head was already written off when the pickup was booked. */
  readonly sourceHerdId?: string;
  readonly headAlreadyRemoved?: number;
}): ScheduledItemState {
  const requested = Math.max(
    1,
    Math.floor(input.pickupDay ?? input.day + PROCESSOR_PICKUP_DEFAULT_DAYS),
  );
  const provenance =
    input.sourceHerdId === undefined
      ? {}
      : {
          sourceHerdId: input.sourceHerdId,
          headAlreadyRemoved: Math.max(0, input.headAlreadyRemoved ?? 0),
        };
  const inventoryProvenance =
    input.soldProductId === undefined ||
    input.inventoryUnit === undefined ||
    input.inventoryBookValueCents === undefined
      ? {}
      : {
          soldProductId: input.soldProductId,
          inventoryUnit: input.inventoryUnit,
          inventoryBookValueCents: input.inventoryBookValueCents,
        };
  return {
    id: `PROC-${input.yearIndex}-${input.day}-${input.scheduledCount + 1}`,
    dueDay: ((requested - 1) % 365) + 1,
    kind: 'processing',
    amountCents: input.amountCents,
    dueYearIndex: input.yearIndex + Math.floor((requested - 1) / 365),
    productId: input.species,
    quantity: input.head,
    unit: input.unit ?? 'head',
    ...provenance,
    ...inventoryProvenance,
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

/**
 * Book value per head from the catalog meat price, live weight and dressing
 * share. One authority shared by the live ring and `get_auction_quote`.
 */
export function auctionBookValueCentsPerHead(
  herd: HerdState,
  options: {
    readonly catalog?: LoadedCatalogBundle;
    readonly geneticsRecords?: readonly GeneticsRecordState[];
  } = {},
): number {
  const fallback = Math.max(
    1,
    Math.round(herd.valueCents / Math.max(1, herd.head)),
  );
  const productId =
    herdCullProductId(herd) ?? CULL_PRODUCT_BY_SPECIES[herd.speciesId];
  const product = options.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  const weightLb =
    (herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 80) *
    2.20462;
  const pricePerLb =
    product === undefined
      ? 0
      : product.base_price.amount_cents /
        (product.base_price.unit === 'dozen' ? 12 : 1);
  const rawValue = Math.round(pricePerLb * weightLb * 0.74);
  const base =
    product !== undefined && Number.isSafeInteger(rawValue) && rawValue > 0
      ? rawValue
      : fallback;
  const adjustment = geneticsBookValueAdjustment(
    options.geneticsRecords ?? [],
    options.catalog?.genetics,
    herd.speciesId,
  );
  const condition = Number.isFinite(herd.conditionScore)
    ? Math.max(1, Math.min(5, herd.conditionScore as number))
    : 3;
  const conditionFactor = 0.85 + ((condition - 1) / 4) * 0.3;
  return Math.max(
    1,
    Math.round(
      base *
        conditionFactor *
        (1 + adjustment.premiumPct / 100 - adjustment.discountPct / 100),
    ),
  );
}

/** Structured live-lot pricing input shared by the ring and the read-only quote. */
export interface AuctionLotPricingInput {
  readonly state: FarmState;
  readonly herd: HerdState;
  readonly head: number;
  readonly seedDraws: readonly number[];
  readonly reserveBasis?: AuctionReserveBasis;
  readonly catalog?: LoadedCatalogBundle;
}

/** One authoritative live-lot valuation: book, grade, welfare, ladder, reserve. */
export interface AuctionLotPricing {
  readonly baseCentsPerHead: number;
  readonly welfareMultiplier: number;
  readonly carcassGrade: string | null;
  readonly gradeMultiplier: number | null;
  readonly welfareAdjustedBaseCentsPerHead: number;
  readonly spreadFraction: number;
  readonly bids: readonly AuctionBid[];
  readonly reserveBasis: AuctionReserveBasis;
  readonly reserveCentsPerHead: number;
}

/**
 * Prices one live-auction lot from persisted state and the published ring
 * terms. The live handler and `get_auction_quote` both call this so the quote
 * cannot advertise a different base, ladder or reserve than the settlement.
 */
export function auctionLotPricing(
  input: AuctionLotPricingInput,
): AuctionLotPricing {
  const { state, herd } = input;
  const welfare = herdWelfare(state, herd);
  const baseCentsPerHead = auctionBookValueCentsPerHead(herd, {
    ...(input.catalog === undefined ? {} : { catalog: input.catalog }),
    geneticsRecords: state.genetics?.records ?? [],
  });
  const carcassGrade =
    herd.speciesId === 'sheep'
      ? sheepCarcassGradeForHerd(herd, {
          lamenessScore: herdLamenessScoreForState(state, herd),
        })
      : null;
  const gradedBaseCentsPerHead =
    carcassGrade === null
      ? baseCentsPerHead
      : Math.round(baseCentsPerHead * gradeMultiplier(carcassGrade));
  const welfareMultiplier = welfarePremiumMultiplier(welfare.score);
  const procedureMultiplier = procedureSaleMultiplier(
    herd.procedures,
    state.clock.day,
  );
  const welfareAdjustedBaseCentsPerHead = Math.round(
    gradedBaseCentsPerHead * welfareMultiplier * procedureMultiplier,
  );
  const ladder = auctionBidsForState(state, {
    head: input.head,
    priceCentsPerHead: welfareAdjustedBaseCentsPerHead,
    seedDraws: input.seedDraws,
  });
  const reserveBasis = input.reserveBasis ?? 'book';
  const reserveFraction =
    reserveBasis === 'premium'
      ? AUCTION_PREMIUM_RESERVE_FRACTION
      : AUCTION_RESERVE_FRACTION;
  return {
    baseCentsPerHead,
    welfareMultiplier,
    carcassGrade,
    gradeMultiplier:
      carcassGrade === null ? null : gradeMultiplier(carcassGrade),
    welfareAdjustedBaseCentsPerHead,
    spreadFraction: ladder.spreadFraction,
    bids: ladder.bids,
    reserveBasis,
    reserveCentsPerHead: Math.round(
      welfareAdjustedBaseCentsPerHead * reserveFraction,
    ),
  };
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

/** Grade ladder for state-derived meat-chicken lots (canonical grade haircuts). */
export type MeatChickenGrade = 'A' | 'B' | 'C' | 'processing';

/**
 * Observed feed-conversion ratio for the current broiler batch, from the
 * persisted `batchFeedKg` / `batchGainKg` accumulators written by the live
 * tick. Returns undefined when no gain has accrued yet so callers can fall
 * back to the state-derived curve read.
 */
export function observedBroilerFeedConversion(
  herd: Pick<HerdState, 'speciesId' | 'batchFeedKg' | 'batchGainKg'>,
): number | undefined {
  if (herd.speciesId !== 'broiler') return undefined;
  const feed = herd.batchFeedKg;
  const gain = herd.batchGainKg;
  if (
    typeof feed !== 'number' ||
    !Number.isFinite(feed) ||
    feed <= 0 ||
    typeof gain !== 'number' ||
    !Number.isFinite(gain) ||
    gain <= 0
  ) {
    return undefined;
  }
  return Math.round((feed / gain) * 100) / 100;
}

/**
 * Single authority for meat-chicken grade. Purpose: both processing outlets
 * and the sale path price the same live condition instead of one outlet
 * forging grade A. Owner: engine/livestock-processing.ts. Sync: uses the
 * published market weight, welfare bands and cull-health threshold; never a
 * caller-supplied label.
 */
export function meatChickenGrade(input: {
  readonly avgWeightKg: number;
  readonly healthPct: number;
  readonly welfareScore: number;
  readonly diseaseActive?: boolean;
  readonly quarantined?: boolean;
  /** State-derived feed-conversion ratio (kg feed per kg gain); poor FCR docks the grade. */
  readonly feedConversionRatio?: number;
}): MeatChickenGrade {
  const weight = Number.isFinite(input.avgWeightKg)
    ? Math.max(0, input.avgWeightKg)
    : 0;
  const health = Number.isFinite(input.healthPct)
    ? Math.max(0, input.healthPct)
    : 0;
  const target = COHORT_MARKET_WEIGHT_KG['broiler'] ?? 0;
  if (
    input.diseaseActive === true ||
    input.quarantined === true ||
    input.welfareScore < WELFARE_MINIMUM_STANDARD
  ) {
    return 'processing';
  }
  let grade: MeatChickenGrade;
  if (health < 70 || weight < target * 0.9) grade = 'C';
  else if (input.welfareScore < WELFARE_PREMIUM_FLOOR || health < 85)
    grade = 'B';
  else grade = 'A';
  // Priced feed-conversion leg (provisional bands): a batch that ate badly
  // for its gain cannot hold grade A, and a very poor converter caps at C.
  const fcr = input.feedConversionRatio;
  if (typeof fcr === 'number' && Number.isFinite(fcr) && fcr > 0) {
    const clamped = Math.min(5, fcr);
    if (clamped >= 2.6) grade = 'C';
    else if (clamped >= 2.2 && grade === 'A') grade = 'B';
  }
  return grade;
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
  /** Persisted clinical-sickness flag; never a caller health/grade label. */
  readonly clinicalSick?: boolean;
  readonly slotDay?: number;
  readonly day?: number;
  /** State-derived carcass grade supplied by the calling outlet; caller args ignored. */
  readonly carcassGrade?: string;
  /** Delivery size for the persisted slot-ledger capacity check. */
  readonly requestedHead?: number;
  /** Already-booked head for this processor and day from the slot ledger. */
  readonly bookedHead?: number;
  /** Finite daily capacity for this processor and day. */
  readonly dailyCapacityHead?: number;
}

/** Structured delivery acceptance result exchanged between livestock processing callers. */
export interface DeliveryAcceptanceResult {
  readonly accepted: boolean;
  readonly priceMultiplier: number;
  readonly reasons: readonly string[];
  readonly nextSlotDay: number | null;
  /** Grade carried into the outlet's price multiplier (defaults to the lowest published beef grade). */
  readonly grade: string;
}

// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
/** Processor gate for live animals: weight, welfare, disease and residue. */
export function processorDeliveryAcceptance(
  input: DeliveryAcceptanceInput,
): DeliveryAcceptanceResult {
  const reasons: string[] = [];
  if (isClinicallySick({ clinicalSick: input.clinicalSick })) {
    reasons.push('clinical sickness');
  }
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
  // Persisted slot-ledger gate: a delivery that would push booked head past
  // the day's finite capacity is refused here, before any outlet removes head.
  if (
    input.requestedHead !== undefined &&
    input.bookedHead !== undefined &&
    input.dailyCapacityHead !== undefined &&
    Number.isSafeInteger(input.requestedHead) &&
    Number.isSafeInteger(input.bookedHead) &&
    Number.isSafeInteger(input.dailyCapacityHead)
  ) {
    if (input.bookedHead + input.requestedHead > input.dailyCapacityHead) {
      reasons.push('processor capacity booked');
    }
  }
  const accepted = reasons.length === 0;
  // The processor is accept/reject-only on carcass weight: out-of-range
  // weights already fail the gate above, so there is no partial weight
  // dockage to price on accepted lots. One published welfare-to-price curve
  // feeds every buyer path; the old ad-hoc premium bands are retired in
  // favour of the canonical multiplier.
  const welfarePremium = welfarePremiumMultiplier(input.welfareScore) - 1;
  const priceMultiplier = Math.round((1 + welfarePremium) * 1000) / 1000;
  return {
    accepted,
    priceMultiplier,
    reasons,
    nextSlotDay: accepted ? (input.slotDay ?? null) : null,
    grade: input.carcassGrade ?? 'standard',
  };
}

/** Structured inputs for a state-derived calf/cull carcass grade. */
export interface CalfCullGradeInput {
  readonly avgWeightKg: number;
  readonly conditionScore: number;
  readonly welfareScore: number;
  readonly epds?: { readonly marbling?: number } | undefined;
}

/**
 * Calf/cull grade from persisted weight, condition, welfare and marbling EPD.
 * Purpose: processing lots carry a real grade so the sale path's canonical
 * `gradeMultiplier` prices a thin, low-welfare cull below a finished animal.
 * Owner: livestock processing; grade vocabulary is the shared grade table.
 * Sync: only emit grades present in market-sale-paths `GRADE_DISCOUNTS`.
 */
export function calfCullGrade(input: CalfCullGradeInput): 'A' | 'B' | 'C' {
  const bodyCondition = Number.isFinite(input.conditionScore)
    ? input.conditionScore
    : 3;
  const welfare = Number.isFinite(input.welfareScore) ? input.welfareScore : 75;
  const weight = Number.isFinite(input.avgWeightKg) ? input.avgWeightKg : 0;
  let demerits = 0;
  if (bodyCondition < 2.5 || welfare < 60) demerits += 1;
  if (bodyCondition < 2 || welfare < 40 || weight <= 0) demerits += 1;
  const marbling = input.epds?.marbling;
  if (
    typeof marbling === 'number' &&
    Number.isFinite(marbling) &&
    marbling >= 0.4
  ) {
    demerits = Math.max(0, demerits - 1);
  }
  return demerits >= 2 ? 'C' : demerits === 1 ? 'B' : 'A';
}

export function calfPreSaleQuote(input: {
  readonly state: FarmState;
  readonly herd: HerdState;
}): {
  readonly calfGrade: 'A' | 'B' | 'C';
  readonly priceCentsPerHead: number;
  readonly enablingTool: string;
} {
  const { herd, state } = input;
  const avgWeightKg = herd.avgWeightKg ?? 0;
  const conditionScore =
    herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct ?? 100);
  const welfareScore = herdWelfare(state, herd).score;
  const marbling = (state.genetics?.records ?? [])
    .filter((record) => record.herdId === herd.id && record.status === 'active')
    .flatMap((record) => {
      const value = record.epds?.['marbling'];
      return typeof value === 'number' && Number.isFinite(value) ? [value] : [];
    });
  const basePriceCentsPerHead = defaultCullPriceCentsPerHead({
    speciesId: herd.speciesId,
    avgWeightKg,
    conditionScore,
  });
  const calfGrade = calfCullGrade({
    avgWeightKg,
    conditionScore,
    welfareScore,
    ...(marbling.length === 0
      ? {}
      : { epds: { marbling: Math.max(...marbling) } }),
  });
  return {
    calfGrade,
    priceCentsPerHead: Math.round(
      basePriceCentsPerHead * gradeMultiplier(calfGrade),
    ),
    enablingTool: 'manage_livestock action=sell',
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

/**
 * Single state-derived carcass grade for every processor outlet. Purpose: the
 * markets `send_to_processing` outlet, `process_livestock` and the observation
 * quote price the same animal identically instead of three copies drifting.
 */
export function carcassGradeForHerd(input: {
  readonly state: FarmState;
  readonly herd: HerdState;
  readonly avgWeightKg: number;
}): string {
  const { state, herd, avgWeightKg } = input;
  const welfare = herdWelfare(state, herd);
  if (herd.speciesId === 'feedlot') return beefCarcassGradeForHerd(herd);
  if (herd.speciesId === 'broiler') {
    return meatChickenGrade({
      avgWeightKg,
      healthPct: herd.healthPct ?? 100,
      welfareScore: welfare.score,
      diseaseActive: herd.disease !== undefined,
      quarantined: herd.disease?.quarantined === true,
      feedConversionRatio:
        observedBroilerFeedConversion(herd) ??
        feedConversionAtWeight(herd.speciesId, avgWeightKg),
    });
  }
  if (herd.speciesId === 'swine') {
    return swineCarcassGradeForHerd(herd, { avgWeightKg });
  }
  if (herd.speciesId === 'sheep') {
    return sheepCarcassGradeForHerd(herd, {
      lamenessScore: herdLamenessScoreForState(state, herd),
    });
  }
  const conditionScore =
    herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct ?? 100);
  return calfCullGrade({
    avgWeightKg,
    conditionScore,
    welfareScore: welfare.score,
  });
}

/**
 * Pre-sale processor quote for one herd. Purpose: an agent can price the
 * carcass conversion, grade, welfare multiplier and expected receivable before
 * committing head, using the same dressing share and grade table the live
 * `send_to_processing` outlet applies. Pure and never mutates state.
 */
export interface ProcessorHerdQuote {
  readonly speciesId: string;
  readonly headCount: number;
  readonly liveWeightKg: number;
  readonly dressingShare: number;
  readonly carcassWeightLb: number;
  readonly carcassGrade: string;
  readonly gradeMultiplier: number;
  readonly welfareScore: number;
  /** Published welfare-to-price curve value (not the transport-adjusted payout). */
  readonly welfareMultiplier: number;
  /** Multiplier actually applied to the carcass basis (welfare x transport). */
  readonly transportPayoutMultiplier: number;
  readonly priceCentsPerLb: number;
  readonly basePayoutCents: number;
  readonly expectedPayoutCents: number;
  readonly payoutBasis: string;
  readonly quoteAvailable: boolean;
  readonly enablingTool: string;
}

export function processorQuoteForHerd(input: {
  readonly state: FarmState;
  readonly herd: HerdState;
  /** Catalog carcass-product price per pound for the species' meat product. */
  readonly priceCentsPerLb: number;
  /** Per-head price for a non-meat cull outlet (spent hens). */
  readonly cullPriceCentsPerHead?: number;
  readonly processorPriceMultiplier?: number;
  readonly transportCondition?: TransportCondition;
  /** Effective live weight when the herd has no persisted average (catalog fallback). */
  readonly liveWeightKg?: number;
}): ProcessorHerdQuote {
  const { state, herd } = input;
  const speciesId = herd.speciesId;
  const headCount = Math.max(0, Math.floor(herd.head));
  const liveWeightKg = Math.max(0, input.liveWeightKg ?? herd.avgWeightKg ?? 0);
  const welfare = herdWelfare(state, herd);
  const carcassGrade = carcassGradeForHerd({
    state,
    herd,
    avgWeightKg: liveWeightKg,
  });
  const dressingShare = dressingShareFor(speciesId);
  const carcassWeightLbValue =
    liveWeightKg > 0
      ? Math.round(carcassWeightLb(speciesId, liveWeightKg) * 10) / 10
      : 0;
  const meatProductId = processorMeatProductId(speciesId);
  let basePayoutCents = 0;
  let payoutBasis: string;
  let quoteAvailable = false;
  if (meatProductId !== undefined) {
    const carcassValue = carcassLotCents({
      speciesId,
      headCount,
      avgWeightKg: liveWeightKg,
      priceCentsPerLb: input.priceCentsPerLb,
      grade: carcassGrade,
      dressingShare,
    });
    basePayoutCents = carcassValue ?? 0;
    quoteAvailable = carcassValue !== null;
    payoutBasis = `${meatProductId} at ${Math.round(dressingShare * 100)}% dressing per head (${carcassGrade})`;
  } else if (speciesId === 'layer') {
    const perHead = input.cullPriceCentsPerHead ?? 0;
    basePayoutCents = perHead * headCount;
    quoteAvailable = perHead > 0 && headCount > 0;
    payoutBasis = 'spent hens per head';
  } else {
    payoutBasis = `state-derived cull quote per head (${carcassGrade})`;
    quoteAvailable = false;
  }
  const transport = processorTransportSettlement({
    condition: input.transportCondition ?? 'standard',
    hours: TRANSPORT_HOURS_TO_PROCESSOR,
    head: headCount,
    welfareScore: welfare.score,
  });
  const transportPayoutMultiplier = transport.payoutMultiplier;
  const processorPriceMultiplier = input.processorPriceMultiplier ?? 1;
  const expectedPayoutCents =
    quoteAvailable && headCount > 0
      ? Math.round(
          Math.round(
            (basePayoutCents / Math.max(1, headCount)) *
              transport.effectiveHead *
              transportPayoutMultiplier,
          ) * processorPriceMultiplier,
        )
      : 0;
  return {
    speciesId,
    headCount,
    liveWeightKg,
    dressingShare,
    carcassWeightLb: carcassWeightLbValue,
    carcassGrade,
    gradeMultiplier: gradeMultiplier(carcassGrade),
    welfareScore: welfare.score,
    welfareMultiplier: welfarePremiumMultiplier(welfare.score),
    transportPayoutMultiplier,
    priceCentsPerLb: input.priceCentsPerLb,
    basePayoutCents,
    expectedPayoutCents,
    payoutBasis,
    quoteAvailable,
    enablingTool: 'send_to_processing',
  };
}

/** Remediation tool for a `processorDeliveryAcceptance` refusal reason. */
export function processorDeliveryRejectionTool(
  reasons: readonly string[],
): string {
  if (reasons.some((reason) => reason.includes('capacity'))) {
    return 'get_processor_queue';
  }
  if (
    reasons.some(
      (reason) => reason === 'underweight' || reason === 'overweight',
    )
  ) {
    return 'manage_herd_work action=schedule kind=weigh';
  }
  if (reasons.some((reason) => reason.includes('welfare'))) {
    return 'manage_livestock action:inspect';
  }
  if (reasons.some((reason) => reason.includes('clinical'))) {
    return 'manage_livestock action:treat';
  }
  if (
    reasons.some((reason) => reason === 'quarantine' || reason === 'withdrawal')
  ) {
    return 'manage_livestock action:standstill_status';
  }
  return 'manage_livestock action:inspect';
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
