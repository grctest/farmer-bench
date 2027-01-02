/**
 * Models the regional custom-hire contractor market: a seeded physical crew
 * pool that money cannot buy away, with a rate curve rising to a fixed ceiling.
 */

import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorRate,
} from './commercial-helpers.ts';
import { npcContractorSharePct } from './competitor-arena.ts';
import { contractorForfeitureCents } from './contractor-terms.ts';
import {
  getCounterpartyReputation,
  reputationServiceFeeMultiplier,
} from './reputation.ts';
import type { FarmState } from './state/types.ts';

/** Published ceiling multiple, re-exported for capacity-model callers. */
export { CONTRACTOR_RATE_CEILING_MULTIPLE };

/** Contractor services that share the capacity model but keep their own seasonal curve. */
export type ContractorService =
  | 'combine_harvest'
  | 'potato_harvest'
  | 'spraying'
  | 'hauling'
  | 'tiling'
  | 'baling'
  | 'trucking'
  | 'till'
  | 'plant'
  | 'drill'
  | 'irrigation'
  | 'construct';

/** Published service ids accepted by booking handlers and state invariants. */
export const CONTRACTOR_SERVICE_IDS: readonly ContractorService[] = [
  'combine_harvest',
  'potato_harvest',
  'spraying',
  'hauling',
  'tiling',
  'baling',
  'trucking',
  'till',
  'plant',
  'drill',
  'irrigation',
  'construct',
];

/** Published display names for contractor services used by discovery readouts. */
export const CONTRACTOR_SERVICE_LABELS: Readonly<
  Record<ContractorService, string>
> = {
  combine_harvest: 'Custom combine harvest',
  potato_harvest: 'Custom potato lifting',
  spraying: 'Custom spraying',
  hauling: 'Custom hauling',
  tiling: 'Tile drainage installation',
  baling: 'Custom baling',
  trucking: 'Custom trucking',
  till: 'Custom tillage',
  plant: 'Custom planting',
  drill: 'Custom drilling',
  irrigation: 'Custom irrigation',
  construct: 'Custom structure construction',
};

/**
 * Contractor service that can perform one work-order operation, if any.
 * Purpose: a capacity-shortfall notice must not promise a contractor for
 * operations the market does not cover. Owner: contractor capacity; Sync:
 * mirrors the service→operation mapping in `contractorBookingWorkOrder`.
 */
export const CONTRACTOR_SERVICE_FOR_OPERATION: Readonly<
  Partial<Record<string, ContractorService>>
> = {
  harvest: 'combine_harvest',
  spray: 'spraying',
  haul: 'hauling',
  till: 'till',
  plant: 'plant',
  bale_straw: 'baling',
  irrigate_run: 'irrigation',
  construct: 'construct',
};

/**
 * Actionable next tool for one contractor service, so a refusal names the tool
 * that does that work; hire-contractor, coop-system and observe-views share it.
 */
export const CONTRACTOR_SERVICE_ENABLING_TOOL: Readonly<
  Record<ContractorService, string>
> = {
  combine_harvest: 'hire_contractor',
  potato_harvest: 'hire_contractor',
  spraying: 'spray_field',
  hauling: 'haul_load',
  tiling: 'hire_contractor',
  baling: 'manage_forage',
  trucking: 'haul_load',
  till: 'hire_contractor',
  plant: 'plant_field',
  drill: 'plant_field',
  irrigation: 'hire_contractor',
  construct: 'hire_contractor',
};

/** Resolves a service id to its next tool; unknown ids fall back to the notice map. */
export function contractorServiceEnablingTool(
  service: string,
): string | undefined {
  return CONTRACTOR_SERVICE_ENABLING_TOOL[service as ContractorService];
}

/** Provisional base price for each service in cents per acre-equivalent unit. */
export const BASE_RATE_CENTS: Record<ContractorService, number> = {
  combine_harvest: 3500,
  // Root lifting is slower than a grain combine pass and the contractor
  // brings a dedicated lifter, so the base rate sits above combine harvest.
  potato_harvest: 4500,
  spraying: 900,
  hauling: 700,
  // Tile installation is priced from the same catalog basis as the public
  // `install_tile` tool (DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95_000)
  // so the contractor and direct paths cannot quote 3–8× different prices for
  // the same asset; contractor capacity and standing still scale this base.
  tiling: 95_000,
  baling: 1400,
  trucking: 900,
  till: 2500,
  plant: 3200,
  drill: 2800,
  irrigation: 1800,
  // One structure is billed as one acre-equivalent crew unit; the fixed unit
  // price sits beside the loader purchase so a farm without a loader can
  // still restore a failed structure through the regional crew.
  construct: 150_000,
};

// @lat: [[machinery-labor#Machinery, labor, and stores#Contractor capacity]]
/** Week of the March-1 crop year at which NPC demand for each service peaks. */
export const PEAK_WEEK: Record<ContractorService, number> = {
  combine_harvest: 30,
  potato_harvest: 27,
  spraying: 16,
  hauling: 31,
  tiling: 38,
  baling: 24,
  trucking: 31,
  till: 5,
  plant: 6,
  drill: 6,
  irrigation: 22,
  construct: 8,
};

/** Width in weeks of the seasonal demand window for each service. */
export const SEASON_SPREAD_WEEKS = 3;

/** Base weekly crew-day pool for each service before seeded variation. */
export const BASE_POOL_CREW_DAYS: Record<ContractorService, number> = {
  combine_harvest: 24,
  potato_harvest: 20,
  spraying: 40,
  hauling: 60,
  tiling: 12,
  baling: 30,
  trucking: 50,
  till: 30,
  plant: 30,
  drill: 20,
  irrigation: 4,
  construct: 8,
};

/** Fraction of a locked booking forfeited when the agent cancels before use. */
export { CONTRACTOR_CANCELLATION_PCT } from './contractor-terms.ts';

/**
 * Published quote/booking horizon in weeks, starting at the current week.
 * Purpose: every surface that shows the regional market (market view, status
 * feed, observation strips, shared market and the booking horizon) must scan
 * the same nine weeks; a private 8 here and 9 there is the drift F-02.
 * Owner: contractor capacity. Sync: quote views, booking horizon and next-week
 * scans all read this one constant.
 */
export const CONTRACTOR_QUOTE_WEEKS = 9;

// @lat: [[engine-support#Engine support utilities#Commerce and friction]]
/** Returns the base rate in cents for a service. */
export function contractorBaseRateCents(service: ContractorService): number {
  const base = BASE_RATE_CENTS[service];
  if (!Number.isFinite(base) || base <= 0) {
    throw new RangeError('contractor base rate must be positive');
  }
  return base;
}

/**
 * Returns the seeded weekly crew-day pool for a service.
 *
 * The pool itself does not grow with price; it only varies week to week within
 * a narrow band so that a week's capacity is knowable in advance but not
 * identical to its neighbours.
 */
export function contractorPoolCrewDays(
  seed: string,
  service: ContractorService,
  weekIndex: number,
  yearIndex = 0,
): number {
  if (!Number.isSafeInteger(weekIndex) || weekIndex < 0) {
    throw new RangeError('week index must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  const draw = uniform(
    seed,
    'contractors',
    yearIndex * 365 + weekIndex * 7,
    rngPhaseCoordinate(yearIndex, 'Morning', service, weekIndex.toString()),
    0,
  );
  const base = BASE_POOL_CREW_DAYS[service];
  return Math.max(1, Math.round(base * (0.85 + 0.3 * draw)));
}

/**
 * Returns the share of the weekly pool already booked by neighbouring farms.
 *
 * Demand follows a seeded bell curve around the service's peak week, so the
 * booked share rises into the window and falls away from it.
 */
export function contractorBookedShare(
  seed: string,
  service: ContractorService,
  weekIndex: number,
  yearIndex = 0,
): number {
  if (!Number.isSafeInteger(weekIndex) || weekIndex < 0) {
    throw new RangeError('week index must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  const weeksFromPeak = (weekIndex - PEAK_WEEK[service]) / SEASON_SPREAD_WEEKS;
  const seasonal = Math.exp(-0.5 * weeksFromPeak * weeksFromPeak);
  const noise = uniform(
    seed,
    'contractors',
    yearIndex * 365 + weekIndex * 7 + 1,
    rngPhaseCoordinate(yearIndex, 'Morning', service, weekIndex.toString()),
    1,
  );
  // NPC farms book progressively harder as the window approaches, and no week
  // is ever completely empty before the window itself.
  const booked = seasonal * (0.55 + 0.45 * noise);
  return Math.max(0, Math.min(1, booked));
}

/** Returns the remaining capacity of a pool as a percentage. */
export function contractorRemainingCapacityPct(
  poolCrewDays: number,
  bookedCrewDays: number,
): number {
  if (!Number.isFinite(poolCrewDays) || poolCrewDays <= 0) {
    throw new RangeError('contractor pool must be positive');
  }
  if (!Number.isFinite(bookedCrewDays) || bookedCrewDays < 0) {
    throw new RangeError('booked crew-days must be non-negative');
  }
  return Math.max(0, Math.min(100, 100 * (1 - bookedCrewDays / poolCrewDays)));
}

/** Quotes the published rate for the requested remaining capacity. */
export function contractorQuotedRateCents(
  baseRateCents: number,
  remainingCapacityPct: number,
): number {
  return contractorRate(baseRateCents, remainingCapacityPct);
}

/**
 * Returns the published regional index for a service week.
 *
 * The index is monotonic in the booked share: it rises as capacity disappears,
 * which lets an agent that watches the Morning briefing price the crunch before
 * it hits the hard 0% cliff.
 */
export function regionalContractorIndex(remainingCapacityPct: number): number {
  if (!Number.isFinite(remainingCapacityPct)) {
    throw new RangeError('remaining capacity must be finite');
  }
  const remaining = Math.max(0, Math.min(100, remainingCapacityPct));
  const bookedShare = 1 - remaining / 100;
  return Math.round(1000 * (1 - Math.sqrt(1 - bookedShare))) / 1000;
}

/** Returns the first week at or after `fromWeek` that still has capacity. */
export function nextWeekWithCapacity(
  remainingPctByWeek: readonly number[],
  fromWeek: number,
  accept?: (weekIndex: number) => boolean,
): number | null {
  if (!Number.isSafeInteger(fromWeek) || fromWeek < 0) {
    throw new RangeError('from week must be a non-negative safe integer');
  }
  for (let week = fromWeek; week < remainingPctByWeek.length; week += 1) {
    if ((remainingPctByWeek[week] ?? 0) > 0 && (accept?.(week) ?? true)) {
      return week;
    }
  }
  return null;
}

/**
 * Returns the first week whose physical pool can absorb `crewDays`, so a published
 * `nextAvailableWeek` is actually bookable; the index is relative to the quotes.
 * An optional `accept` predicate lets a caller also enforce an agronomic gate
 * (for example the crop's soil-temperature forecast) so the scan never points
 * at a week that has capacity but cannot be planted.
 */
export function nextWeekWithCapacityFor(
  quotes: readonly ContractorWeekQuote[],
  fromWeek: number,
  crewDays: number,
  context: ContractorCapacityContext = {},
  contextForWeek?: (weekIndex: number) => ContractorCapacityContext,
  accept?: (weekIndex: number) => boolean,
): number | null {
  if (!Number.isSafeInteger(fromWeek) || fromWeek < 0) {
    throw new RangeError('from week must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(crewDays) || crewDays <= 0) {
    throw new RangeError('crew days must be a positive safe integer');
  }
  for (let week = fromWeek; week < quotes.length; week += 1) {
    const quote = quotes[week];
    if (quote === undefined) continue;
    if (accept !== undefined && !accept(week)) continue;
    const availableCrewDays = contractorAvailableCrewDays(
      quote,
      contextForWeek?.(week) ?? context,
    );
    if (availableCrewDays >= crewDays) return week;
  }
  return null;
}

/**
 * A confirmed contractor booking with its locked rate; forfeiture is derived from
 * the locked cost, never carried here, so no offer can change the 25% term.
 */
export interface ContractorBooking {
  readonly service: ContractorService;
  readonly weekIndex: number;
  readonly crewDays: number;
  readonly rateCents: number;
  readonly quotedRateCents: number;
  readonly locked: boolean;
  /** A caller offer carried for disclosure; it never prices the booking. */
  readonly offeredRateIgnoredCents?: number;
}

/** Outcome of a booking attempt; the failure case carries the published code. */
export type ContractorBookingResult =
  | { readonly ok: true; readonly booking: ContractorBooking }
  | {
      readonly ok: false;
      readonly code: 'CONTRACTOR_UNAVAILABLE';
      readonly nextAvailableWeek: number | null;
      readonly remainingCapacityPct: number;
    };

/** Describes the market state an agent is quoted against. */
export interface ContractorWeekQuote {
  readonly service: ContractorService;
  readonly weekIndex: number;
  readonly poolCrewDays: number;
  readonly bookedCrewDays: number;
  readonly remainingCapacityPct: number;
  readonly baseRateCents: number;
  readonly quotedRateCents: number;
  readonly index: number;
}

/**
 * Builds the published market state for one service week.
 *
 * Every field here is agent-visible through the Morning briefing; nothing about
 * the underlying seed is exposed.
 */
export function contractorWeekQuote(
  seed: string,
  service: ContractorService,
  weekIndex: number,
  yearIndex = 0,
): ContractorWeekQuote {
  // Normalize the absolute week so a quote scanned past week 52 of year N is
  // the same seeded pool/demand row as week 0 of year N+1.
  const absoluteWeek = yearIndex * 52 + weekIndex;
  const normalizedYearIndex = Math.floor(absoluteWeek / 52);
  const normalizedWeekIndex = absoluteWeek % 52;
  const poolCrewDays = contractorPoolCrewDays(
    seed,
    service,
    normalizedWeekIndex,
    normalizedYearIndex,
  );
  const bookedCrewDays = Math.round(
    poolCrewDays *
      contractorBookedShare(
        seed,
        service,
        normalizedWeekIndex,
        normalizedYearIndex,
      ),
  );
  const remainingCapacityPct = contractorRemainingCapacityPct(
    poolCrewDays,
    bookedCrewDays,
  );
  const baseRateCents = contractorBaseRateCents(service);
  return {
    service,
    weekIndex,
    poolCrewDays,
    bookedCrewDays,
    remainingCapacityPct,
    baseRateCents,
    quotedRateCents:
      remainingCapacityPct > 0
        ? contractorQuotedRateCents(baseRateCents, remainingCapacityPct)
        : 0,
    index: regionalContractorIndex(remainingCapacityPct),
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/**
 * Attempts to book contractor capacity for a week. The offered price is accepted
 * only to prove that raising it cannot create crews; the offer never prices the job.
 */
export function bookContractor(options: {
  readonly seed: string;
  readonly service: ContractorService;
  readonly weekIndex: number;
  readonly crewDays: number;
  readonly offeredRateCents?: number;
  readonly bookedCrewDays?: number;
  readonly bookedCrewDaysForWeek?: (weekIndex: number) => number;
  readonly contractorScore?: number;
  readonly npcBookedSharePct?: number;
  readonly yearIndex?: number;
}): ContractorBookingResult {
  const { seed, service, weekIndex, crewDays, yearIndex = 0 } = options;
  if (!Number.isSafeInteger(crewDays) || crewDays <= 0) {
    throw new RangeError('crew days must be a positive safe integer');
  }
  if (
    options.offeredRateCents !== undefined &&
    (!Number.isSafeInteger(options.offeredRateCents) ||
      options.offeredRateCents < 0)
  ) {
    throw new RangeError('offered rate must be non-negative whole cents');
  }
  const bookedCrewDaysForWeek =
    options.bookedCrewDaysForWeek ??
    ((week: number) =>
      week === weekIndex ? (options.bookedCrewDays ?? 0) : 0);
  const contextForWeek = (week: number): ContractorCapacityContext => ({
    bookedCrewDays: bookedCrewDaysForWeek(week),
    ...(options.contractorScore === undefined
      ? {}
      : { contractorScore: options.contractorScore }),
    ...(options.npcBookedSharePct === undefined
      ? {}
      : { npcBookedSharePct: options.npcBookedSharePct }),
  });
  const quote = contractorWeekQuote(seed, service, weekIndex, yearIndex);
  const remainingCapacityPct = contractorAdjustedRemainingPct(
    quote,
    contextForWeek(weekIndex),
  );
  // Standing changes queue priority, never headcount: the shared helper caps
  // at the physically free crew-days so a trusted farm cannot book more than
  // the regional pool actually holds.
  const availableCrewDays = contractorAvailableCrewDays(
    quote,
    contextForWeek(weekIndex),
  );
  if (remainingCapacityPct > 0 && crewDays <= availableCrewDays) {
    // One price authority: the charged rate is the same price-basis quote
    // every read tool publishes (own booked drawdown only, no standing or
    // arena overlay), so the agent is never charged a rate other than the
    // one it was shown.
    const rateCents = contractorPriceRateCents(
      quote,
      contextForWeek(weekIndex),
    );
    return {
      ok: true,
      booking: {
        service,
        weekIndex,
        crewDays,
        rateCents,
        quotedRateCents: rateCents,
        locked: true,
        ...(options.offeredRateCents === undefined
          ? {}
          : { offeredRateIgnoredCents: options.offeredRateCents }),
      },
    };
  }
  // Fully booked (or too little room for the request): report the next week
  // whose pool can actually absorb this crew size. No price changes that.
  // Scan the published nine-week horizon so the recovery hint reaches every
  // bookable week the quote surface shows.
  const candidateQuotes = Array.from(
    { length: CONTRACTOR_QUOTE_WEEKS },
    (_unused, offset) =>
      contractorWeekQuote(seed, service, weekIndex + offset, yearIndex),
  );
  const nextOffset = nextWeekWithCapacityFor(
    candidateQuotes,
    0,
    crewDays,
    contextForWeek(weekIndex),
    (offset) => contextForWeek(weekIndex + offset),
  );
  return {
    ok: false,
    code: 'CONTRACTOR_UNAVAILABLE',
    nextAvailableWeek: nextOffset === null ? null : weekIndex + nextOffset,
    remainingCapacityPct,
  };
}

/** Seam describing an agent-specific drawdown and reputation adjustment. */
export interface ContractorCapacityContext {
  readonly bookedCrewDays?: number;
  readonly contractorScore?: number;
  /** NPC share of the shared contractor pool (0-100); absent means no arena. */
  readonly npcBookedSharePct?: number;
}

/**
 * Applies booked-crew-day drawdown, reputation and the shared arena's NPC
 * share to a published week quote, so a booking gate and a competitor read
 * cannot quote different remaining capacity for the same service/week.
 */
export function contractorAdjustedRemainingPct(
  quote: ContractorWeekQuote,
  context: ContractorCapacityContext = {},
): number {
  const drawn = applyContractorBookings(
    quote.poolCrewDays,
    quote.bookedCrewDays,
    context.bookedCrewDays ?? 0,
  );
  const adjusted = reputationAdjustedContractorCapacityPct(
    drawn,
    context.contractorScore ?? 50,
  );
  const npcShare = context.npcBookedSharePct;
  if (npcShare === undefined) return adjusted;
  const farmShare = 1 - Math.max(0, Math.min(100, npcShare)) / 100;
  return Math.round(adjusted * farmShare * 100) / 100;
}

/**
 * Published pricing capacity: the seeded regional market plus this farm's own
 * booked crew-days, with no standing multiplier and no arena NPC overlay.
 * Purpose: capacity is set by physical scarcity and priority; the rate then
 * applies the standing service-fee multiplier on top of this pricing basis.
 * Owner: contractor capacity.
 */
export function contractorPriceRemainingPct(
  quote: ContractorWeekQuote,
  context: ContractorCapacityContext = {},
): number {
  return applyContractorBookings(
    quote.poolCrewDays,
    quote.bookedCrewDays,
    context.bookedCrewDays ?? 0,
  );
}

/**
 * Published and charged per-acre price on the shared pricing basis, scaled by
 * contractor standing through the service-fee multiplier. Neutral (50) yields
 * exactly the published market rate so untouched saves and golden quotes do not
 * drift; trusted standing lowers the farm's contractor bill.
 */
export function contractorPriceRateCents(
  quote: ContractorWeekQuote,
  context: ContractorCapacityContext = {},
): number {
  const remainingPct = contractorPriceRemainingPct(quote, context);
  if (remainingPct <= 0) return 0;
  const base = contractorQuotedRateCents(quote.baseRateCents, remainingPct);
  const multiplier = contractorFeeMultiplier(context.contractorScore ?? 50);
  return Math.max(1, Math.ceil((base * multiplier) / 10) * 10);
}

/**
 * Crew-days this farm can actually book in one quoted week: one figure for the
 * booking gate and the published shelf row, capped at the physically free days.
 */
export function contractorAvailableCrewDays(
  quote: ContractorWeekQuote,
  context: ContractorCapacityContext = {},
): number {
  const remainingCapacityPct = contractorAdjustedRemainingPct(quote, context);
  const physicalFreePct = contractorRemainingCapacityPct(
    quote.poolCrewDays,
    quote.bookedCrewDays + (context.bookedCrewDays ?? 0),
  );
  return Math.min(
    Math.floor((remainingCapacityPct / 100) * quote.poolCrewDays),
    Math.floor((physicalFreePct / 100) * quote.poolCrewDays),
  );
}

/** Returns the penalty forfeited when a locked booking is cancelled unused.
 * Takes the locked cost (the one booking basis); the optional `_crewDays`
 * argument remains only for source-compatible callers and is ignored. */
export function cancellationPenaltyCents(
  lockedCostCents: number,
  _crewDays = 1,
): number {
  return contractorForfeitureCents(lockedCostCents);
}

/** Alias for the locked-cost forfeiture (the one booking unit). */
export const contractorCancellationPenaltyCents = contractorForfeitureCents;

export function cancellationPenaltyFromCostCents(
  lockedCostCents: number,
): number {
  return cancellationPenaltyCents(lockedCostCents);
}

/** Applies the booked-share drawdown to a pool and returns the new remaining pct. */
export function applyContractorBookings(
  poolCrewDays: number,
  bookedCrewDays: number,
  additionalCrewDays: number,
): number {
  if (!Number.isSafeInteger(additionalCrewDays) || additionalCrewDays < 0) {
    throw new RangeError('additional crew days must be a safe integer');
  }
  return contractorRemainingCapacityPct(
    poolCrewDays,
    bookedCrewDays + additionalCrewDays,
  );
}

/**
 * Published standing multiplier applied to the regional contractor pool.
 * Purpose: one number the UI can show instead of re-deriving the 0.8-1.2x
 * band from the raw score. Neutral (50) is 1.0; the ends are 0.8 and 1.2.
 */
export function contractorAllocationFactor(contractorScore: number): number {
  const score = Number.isFinite(contractorScore)
    ? Math.max(0, Math.min(100, contractorScore))
    : 50;
  return 0.8 + score / 250;
}

/**
 * Standing multiplier applied to the contractor's published per-acre rate.
 * Purpose: standing is not only a queue-priority signal — a better contractor
 * relationship lowers the cash bill inside the same 0.95..1.05 service-fee
 * band as other professional fees. Neutral (50) is exactly 1.0.
 */
export function contractorFeeMultiplier(contractorScore: number): number {
  const score = Number.isFinite(contractorScore)
    ? Math.max(0, Math.min(100, contractorScore))
    : 50;
  return reputationServiceFeeMultiplier(score);
}

/**
 * Adjusts the share of a regional contractor pool available to this farm from
 * its contractor reputation. Neutral (50) is unchanged; this is a
 * priority/allocation signal, so callers such as bookContractor cap the
 * resulting headcount at the physically free crew-days.
 */
export function reputationAdjustedContractorCapacityPct(
  remainingCapacityPct: number,
  contractorScore: number,
): number {
  if (!Number.isFinite(remainingCapacityPct)) {
    throw new RangeError('remaining capacity must be finite');
  }
  const factor = contractorAllocationFactor(contractorScore);
  return Math.max(
    0,
    Math.min(100, Math.round(remainingCapacityPct * factor * 100) / 100),
  );
}

/**
 * Crew-days booked on this farm for one contractor service week: an agent's own
 * prior bookings must not double-count against the seasonal pool. The crop year
 * comes from `dueYearIndex`, so a later-year booking cannot suppress this year's
 * capacity. Honoured bookings write a `hire_contractor_crew` marker at
 * settlement so their drawdown survives the scheduled row leaving state.
 */
export function bookedCrewDaysForWeek(
  state: FarmState,
  service: string,
  weekIndex: number,
  yearIndex: number = state.clock.yearIndex,
): number {
  const scheduledDays = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.productId === service &&
        (item.dueYearIndex ?? state.clock.yearIndex) === yearIndex,
    )
    .reduce((total, item) => {
      const spec = item.contractorSpec as
        | { readonly startDay?: number; readonly endDay?: number }
        | undefined;
      const startDay = spec?.startDay ?? item.dueDay ?? 1;
      const endDay = spec?.endDay ?? startDay;
      const firstWeek = Math.floor((startDay - 1) / 7);
      const lastWeek = Math.floor((endDay - 1) / 7);
      if (weekIndex < firstWeek || weekIndex > lastWeek) return total;
      const weekCount = lastWeek - firstWeek + 1;
      const quantity = Math.max(0, item.quantity ?? 0);
      const perWeek = Math.floor(quantity / weekCount);
      const remainder = quantity % weekCount;
      return total + perWeek + (weekIndex - firstWeek < remainder ? 1 : 0);
    }, 0);
  // Immediate hires and accepted custom jobs consume the same physical crew
  // pool but complete without a scheduled booking row. They persist a crew-day
  // marker so a second quote in the same week sees the reduced pool.
  const markerDays = (prefix: string): number => {
    const value =
      state.programsState?.funds?.[
        `${prefix}:${yearIndex}:${weekIndex}:${service}`
      ] ?? 0;
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  };
  return (
    scheduledDays +
    markerDays('hire_contractor_crew') +
    markerDays('custom_job_crew')
  );
}

/** Reserved program-funds key prefix for farm crew-day consumption markers. */
export const CONTRACTOR_CREW_MARKER_PREFIXES = [
  'hire_contractor_crew',
  'custom_job_crew',
] as const;

export type ContractorCrewMarkerPrefix =
  (typeof CONTRACTOR_CREW_MARKER_PREFIXES)[number];

/**
 * Drops crew-day consumption markers older than the current crop year so the
 * reserved program-funds seam stays bounded across multi-year runs.
 */
export function pruneContractorCrewMarkers(
  funds: Readonly<Record<string, number>>,
  currentYearIndex: number,
): Record<string, number> {
  const pruned: Record<string, number> = {};
  for (const [key, value] of Object.entries(funds)) {
    const match = /^(?:hire_contractor_crew|custom_job_crew):(\d+):/.exec(key);
    if (match !== null && Number(match[1]) < currentYearIndex) continue;
    pruned[key] = value;
  }
  return pruned;
}

/**
 * Adds persisted crew-day consumption for one service week, pruning markers
 * from earlier years in the same write so the seam stays bounded.
 */
export function accumulateContractorCrewMarker(
  funds: Readonly<Record<string, number>>,
  options: {
    readonly prefix?: ContractorCrewMarkerPrefix;
    readonly yearIndex: number;
    readonly weekIndex: number;
    readonly service: string;
    readonly crewDays: number;
  },
): Record<string, number> {
  const prefix = options.prefix ?? 'hire_contractor_crew';
  const pruned = pruneContractorCrewMarkers(funds, options.yearIndex);
  const key = `${prefix}:${options.yearIndex}:${options.weekIndex}:${options.service}`;
  const existing = pruned[key] ?? 0;
  return {
    ...pruned,
    [key]:
      (Number.isFinite(existing) ? Math.max(0, existing) : 0) +
      Math.max(0, options.crewDays),
  };
}

// @lat: [[scheduler#Work scheduling#Contractor service contracts]]
/** Agent-specific contractor capacity context derived from state. */
export function contractorContext(
  state: FarmState,
  service: string,
  weekIndex: number,
  yearIndex: number = state.clock.yearIndex,
): {
  bookedCrewDays: number;
  contractorScore: number;
  npcBookedSharePct: number;
} {
  return {
    bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex, yearIndex),
    contractorScore: getCounterpartyReputation(state, 'contractor').score,
    npcBookedSharePct: npcContractorSharePct(
      state.competitors,
      state.contractorCapacityPct ?? 100,
    ),
  };
}

/** One service's bookable capacity for a week, derived from current state. */
export interface ContractorWeekAvailability {
  readonly service: ContractorService;
  readonly weekIndex: number;
  readonly availableCrewDays: number;
  readonly remainingCapacityPct: number;
  readonly quotedRateCentsPerAcre: number;
}

/**
 * Published, bookable contractor capacity for one service week: the same
 * adjusted share the booking gate charges, so a capacity readout and a hire
 * cannot disagree about what the market can absorb this week.
 */
export function contractorWeekAvailabilityForState(
  state: FarmState,
  service: ContractorService,
  weekIndex: number,
  seed: string,
  yearIndex: number = state.clock.yearIndex,
): ContractorWeekAvailability {
  const quote = contractorWeekQuote(seed, service, weekIndex, yearIndex);
  const context = contractorContext(state, service, weekIndex, yearIndex);
  const remainingCapacityPct = contractorAdjustedRemainingPct(quote, context);
  return {
    service,
    weekIndex,
    availableCrewDays: contractorAvailableCrewDays(quote, context),
    remainingCapacityPct,
    quotedRateCentsPerAcre: contractorPriceRateCents(quote, context),
  };
}

/** Every published contractor service's current-week bookable capacity. */
export function contractorWeekCapacityForState(
  state: FarmState,
  seed: string,
  weekIndex: number = Math.max(0, Math.floor((state.clock.day - 1) / 7)),
  yearIndex: number = state.clock.yearIndex,
): readonly ContractorWeekAvailability[] {
  return CONTRACTOR_SERVICE_IDS.map((service) =>
    contractorWeekAvailabilityForState(
      state,
      service,
      weekIndex,
      seed,
      yearIndex,
    ),
  );
}
