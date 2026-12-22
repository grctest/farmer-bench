/**
 * Models the regional custom-hire contractor market: a seeded physical crew
 * pool that money cannot buy away, with a rate curve rising to a fixed ceiling.
 */
import {
  CONTRACTOR_CANCELLATION_PCT,
  contractorForfeitureCents,
} from './contractor-terms.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  CONTRACTOR_RATE_CEILING_MULTIPLE,
  contractorRate,
} from './commercial-helpers.ts';

/** Published ceiling multiple, re-exported for capacity-model callers. */
export { CONTRACTOR_RATE_CEILING_MULTIPLE };

/** Contractor services that share the capacity model but keep their own seasonal curve. */
export type ContractorService =
  | 'combine_harvest'
  | 'spraying'
  | 'hauling'
  | 'tiling'
  | 'baling'
  | 'trucking'
  | 'till'
  | 'plant'
  | 'drill';

/** Published service ids accepted by booking handlers and state invariants. */
export const CONTRACTOR_SERVICE_IDS: readonly ContractorService[] = [
  'combine_harvest',
  'spraying',
  'hauling',
  'tiling',
  'baling',
  'trucking',
  'till',
  'plant',
  'drill',
];

/** Published display names for contractor services used by discovery readouts. */
export const CONTRACTOR_SERVICE_LABELS: Readonly<
  Record<ContractorService, string>
> = {
  combine_harvest: 'Custom combine harvest',
  spraying: 'Custom spraying',
  hauling: 'Custom hauling',
  tiling: 'Tile drainage installation',
  baling: 'Custom baling',
  trucking: 'Custom trucking',
  till: 'Custom tillage',
  plant: 'Custom planting',
  drill: 'Custom drilling',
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
};

/**
 * Actionable next tool for one contractor service, so a refusal names the tool
 * that does that work; hire-contractor, coop-system and observe-views share it.
 */
export const CONTRACTOR_SERVICE_ENABLING_TOOL: Readonly<
  Record<ContractorService, string>
> = {
  combine_harvest: 'hire_contractor',
  spraying: 'spray_field',
  hauling: 'haul_load',
  tiling: 'hire_contractor',
  baling: 'manage_forage',
  trucking: 'haul_load',
  till: 'hire_contractor',
  plant: 'plant_field',
  drill: 'plant_field',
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
  spraying: 900,
  hauling: 700,
  tiling: 12_000,
  baling: 1400,
  trucking: 900,
  till: 2500,
  plant: 3200,
  drill: 2800,
};

// @lat: [[machinery-labor#Machinery, labor, and stores#Contractor capacity]]
/** Week of the March-1 crop year at which NPC demand for each service peaks. */
export const PEAK_WEEK: Record<ContractorService, number> = {
  combine_harvest: 30,
  spraying: 16,
  hauling: 31,
  tiling: 38,
  baling: 24,
  trucking: 31,
  till: 5,
  plant: 6,
  drill: 6,
};

/** Width in weeks of the seasonal demand window for each service. */
export const SEASON_SPREAD_WEEKS = 3;

/** Base weekly crew-day pool for each service before seeded variation. */
export const BASE_POOL_CREW_DAYS: Record<ContractorService, number> = {
  combine_harvest: 24,
  spraying: 40,
  hauling: 60,
  tiling: 12,
  baling: 30,
  trucking: 50,
  till: 30,
  plant: 30,
  drill: 20,
};

/** Fraction of a locked booking forfeited when the agent cancels before use. */
export { CONTRACTOR_CANCELLATION_PCT } from './contractor-terms.ts';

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
): number | null {
  if (!Number.isSafeInteger(fromWeek) || fromWeek < 0) {
    throw new RangeError('from week must be a non-negative safe integer');
  }
  for (let week = fromWeek; week < remainingPctByWeek.length; week += 1) {
    if ((remainingPctByWeek[week] ?? 0) > 0) return week;
  }
  return null;
}

/**
 * Returns the first week whose physical pool can absorb `crewDays`, so a published
 * `nextAvailableWeek` is actually bookable; the index is relative to the quotes.
 */
export function nextWeekWithCapacityFor(
  quotes: readonly ContractorWeekQuote[],
  fromWeek: number,
  crewDays: number,
  context: ContractorCapacityContext = {},
  contextForWeek?: (weekIndex: number) => ContractorCapacityContext,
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
    const remaining = contractorAdjustedRemainingPct(
      quote,
      contextForWeek?.(week) ?? context,
    );
    const availableCrewDays = Math.floor(
      (remaining / 100) * quote.poolCrewDays,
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
  const poolCrewDays = contractorPoolCrewDays(
    seed,
    service,
    weekIndex,
    yearIndex,
  );
  const bookedCrewDays = Math.round(
    poolCrewDays * contractorBookedShare(seed, service, weekIndex, yearIndex),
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
    // Standing changes queue priority, never price: the rate reads the
    // market's own remaining capacity, not the agent-adjusted one.
    const rateCents = contractorQuotedRateCents(
      quote.baseRateCents,
      quote.remainingCapacityPct,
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
  const candidateQuotes = Array.from({ length: 8 }, (_unused, offset) =>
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

/** Returns the penalty forfeited when a locked booking is cancelled unused. */
export function cancellationPenaltyCents(
  rateCents: number,
  crewDays: number,
): number {
  if (!Number.isFinite(rateCents) || rateCents < 0) {
    throw new RangeError('rate must be a finite non-negative amount');
  }
  if (!Number.isSafeInteger(crewDays) || crewDays <= 0) {
    throw new RangeError('crew days must be a positive safe integer');
  }
  return Math.round(rateCents * crewDays * CONTRACTOR_CANCELLATION_PCT);
}

/** Alias for the locked-cost forfeiture (the one booking unit). */
export const contractorCancellationPenaltyCents = contractorForfeitureCents;

export function cancellationPenaltyFromCostCents(
  lockedCostCents: number,
): number {
  return contractorForfeitureCents(lockedCostCents);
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
