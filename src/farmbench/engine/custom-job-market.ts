/**
 * Neighbour-authored custom-work offers and accepted-job settlement.
 *
 * Offers are published by the neighbours on the extended seam, never invented
 * by the caller. A job pays only after it is accepted, only at the published
 * terms, and only inside the owner-hour budget; a repeated acceptance cannot
 * settle the same offer twice.
 */
import {
  ancillaryIncomeCents,
  cappedAncillaryIncomeCents,
  customWorkLateLiabilityCents,
  customWorkRevenueCents,
  ownerHourConflict,
  seasonAncillaryRemainingCents,
} from './ancillary-income.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/** Published daily owner-hour budget for ancillary/custom work. */
export const CUSTOM_JOB_OWNER_HOURS_AVAILABLE = 12;

/** Published hours per unit for a custom-job service. */
export const CUSTOM_JOB_HOURS_PER_UNIT: Readonly<Record<string, number>> = {
  custom_harvest: 2,
  custom_tillage: 1.5,
  custom_spraying: 1,
  custom_hauling: 0.5,
  custom_work: 1,
};

/** One neighbour-authored, published custom-work offer. */
export interface CustomJobOffer {
  readonly offerId: string;
  readonly clientId: string;
  readonly neighbourName: string;
  readonly service: string;
  readonly rateCents: number;
  readonly units: number;
  readonly hoursPerUnit: number;
  readonly deadlineDay: number;
  readonly deadlineYearIndex: number;
  readonly licenceRequired: boolean;
  readonly source: 'neighbour' | 'posted_offer';
}

/** Settled state for an accepted custom job. */
export interface SettledCustomJob {
  readonly offerId: string;
  readonly clientId: string;
  readonly revenueCents: number;
  readonly ownerHours: number;
  readonly settledYearIndex: number;
  readonly settledDay: number;
}

/** Persistent seam for accepted custom jobs. */
export interface CustomJobMarketState {
  readonly acceptedOfferIds: readonly string[];
  readonly settled: readonly SettledCustomJob[];
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly customJobMarket?: CustomJobMarketState;
  }
}

function customJobsFor(state: FarmState): CustomJobMarketState {
  return (
    state.extendedSystems?.customJobMarket ?? {
      acceptedOfferIds: [],
      settled: [],
    }
  );
}

function withCustomJobs(
  state: FarmState,
  jobs: CustomJobMarketState,
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, customJobMarket: jobs },
  };
}

/**
 * Owner hours for a custom job, derived from published units and hours per
 * unit. The computation is unconditional: an omitted `hours` argument never
 * removes the owner-hour conflict check.
 */
export function customJobOwnerHours(
  offer: Pick<CustomJobOffer, 'units' | 'hoursPerUnit'>,
  offFarmHours = 0,
): number {
  const extra = Number.isFinite(offFarmHours) ? Math.max(0, offFarmHours) : 0;
  return Math.round(offer.units * offer.hoursPerUnit + extra);
}

/**
 * Published custom-work offers. Every offer is authored by a known neighbour
 * (or by an explicitly posted offer on the programs seam); the caller cannot
 * supply a rate, unit count or client that is not already published.
 */
export function publishedCustomJobOffers(state: FarmState): CustomJobOffer[] {
  const offers: CustomJobOffer[] = [];
  for (const neighbour of state.neighbours ?? []) {
    if (neighbour.kind !== 'farm' && neighbour.kind !== 'coop') continue;
    const index = offers.length;
    const service = index % 2 === 0 ? 'custom_harvest' : 'custom_tillage';
    offers.push({
      offerId: `neighbour:${neighbour.id}:${service}`,
      clientId: `neighbour:${neighbour.id}`,
      neighbourName: neighbour.name,
      service,
      rateCents: 4_000 + (index % 4) * 500,
      units: 2 + (index % 3),
      hoursPerUnit: CUSTOM_JOB_HOURS_PER_UNIT[service] ?? 1,
      deadlineDay: Math.min(365, state.clock.day + 7 + (index % 5)),
      deadlineYearIndex: state.clock.yearIndex,
      licenceRequired: false,
      source: 'neighbour',
    });
  }
  for (const entry of state.programsState?.applications ?? []) {
    const parts = entry.split(':');
    const offerKey = parts[1];
    if (
      parts[0] !== 'custom_offer' ||
      parts.length !== 5 ||
      offerKey === undefined
    )
      continue;
    const rateCents = Number(parts[2]);
    const units = Number(parts[3]);
    if (
      !Number.isSafeInteger(rateCents) ||
      rateCents <= 0 ||
      !Number.isSafeInteger(units) ||
      units <= 0
    ) {
      continue;
    }
    offers.push({
      offerId: offerKey,
      clientId: `neighbour:${offerKey}`,
      neighbourName: offerKey,
      service: 'custom_work',
      rateCents,
      units,
      hoursPerUnit: CUSTOM_JOB_HOURS_PER_UNIT['custom_work'] ?? 1,
      deadlineDay: Math.min(365, state.clock.day + 7),
      deadlineYearIndex: state.clock.yearIndex,
      licenceRequired: parts[4] === '1',
      source: 'posted_offer',
    });
  }
  return offers;
}

/** One published offer by id, or undefined when no such offer exists. */
function publishedCustomJobOffer(
  state: FarmState,
  offerId: string,
): CustomJobOffer | undefined {
  return publishedCustomJobOffers(state).find(
    (offer) => offer.offerId === offerId,
  );
}

/** Read-only quote: the published neighbour terms an agent may accept. */
export function quoteCustomJob(
  state: FarmState,
  offerId: string,
): {
  readonly code: 'OK' | 'NO_OFFER';
  readonly data: unknown;
} {
  const offers = publishedCustomJobOffers(state);
  if (offerId.length > 0) {
    const offer = offers.find((candidate) => candidate.offerId === offerId);
    return offer === undefined
      ? { code: 'NO_OFFER', data: { offerId, offers } }
      : {
          code: 'OK',
          data: {
            offer,
            ownerHours: customJobOwnerHours(offer),
            accepted: customJobsFor(state).acceptedOfferIds.includes(offerId),
          },
        };
  }
  return {
    code: offers.length === 0 ? 'NO_OFFER' : 'OK',
    data: {
      offers,
      ownerHours: offers.reduce(
        (total, offer) => total + customJobOwnerHours(offer),
        0,
      ),
    },
  };
}

/**
 * Accept and settle one published custom job. Settlement uses only the
 * published rate/units, runs the owner-hour conflict unconditionally, and is
 * idempotent per offer id.
 */
export function acceptCustomJob(
  state: FarmState,
  offerId: string,
  options: {
    readonly offFarmHours?: number;
    readonly completed?: boolean;
    readonly daysLate?: number;
  } = {},
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const offer = publishedCustomJobOffer(state, offerId);
  if (offer === undefined) {
    return { state, code: 'NO_OFFER', data: { offerId } };
  }
  const jobs = customJobsFor(state);
  if (jobs.acceptedOfferIds.includes(offerId)) {
    return {
      state,
      code: 'ALREADY_ACCEPTED',
      data: { offerId, clientId: offer.clientId },
    };
  }
  if (
    offer.licenceRequired &&
    !(state.programsState?.applications ?? []).includes('custom_work_licence')
  ) {
    return {
      state,
      code: 'LICENCE_REQUIRED',
      data: { offerId, reason: 'this offer requires a custom-work licence' },
    };
  }
  const canonicalClient = offer.clientId.replace(/^neighbour:/, '');
  const daysLate = Math.max(0, Math.round(options.daysLate ?? 0));
  const completed = options.completed !== false;
  if (
    (daysLate > 0 || !completed) &&
    !(state.neighbours ?? []).some(
      (neighbour) => neighbour.id === canonicalClient,
    )
  ) {
    return {
      state,
      code: 'UNKNOWN_NEIGHBOUR',
      data: { offerId, clientId: offer.clientId },
    };
  }
  const offFarmHours = Math.max(0, options.offFarmHours ?? 0);
  const ownerHours = customJobOwnerHours(offer, offFarmHours);
  if (ownerHourConflict(ownerHours, CUSTOM_JOB_OWNER_HOURS_AVAILABLE)) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: {
        offerId,
        ownerHours,
        ownerHoursAvailable: CUSTOM_JOB_OWNER_HOURS_AVAILABLE,
      },
    };
  }
  const phase = state.clock.phase === 'night' ? 'evening' : state.clock.phase;
  const sameSeason = jobs.settled.some(
    (job) => job.settledYearIndex === state.clock.yearIndex,
  );
  const seasonIncomeCents = sameSeason
    ? jobs.settled.reduce(
        (total, job) =>
          job.settledYearIndex === state.clock.yearIndex
            ? total + job.revenueCents
            : total,
        0,
      )
    : 0;
  const grossCents = ancillaryIncomeCents(
    offFarmHours,
    0,
    customWorkRevenueCents(offer.rateCents, offer.units),
    Number.MAX_SAFE_INTEGER,
  );
  const capped = cappedAncillaryIncomeCents(grossCents, phase);
  const revenueCents = Math.min(
    capped.incomeCents,
    seasonAncillaryRemainingCents(seasonIncomeCents),
  );
  const liabilityCents = Math.min(
    revenueCents,
    customWorkLateLiabilityCents({
      rateCents: offer.rateCents,
      units: offer.units,
      daysLate,
    }) + (completed ? 0 : Math.round(offer.rateCents * offer.units * 0.25)),
  );
  const netCents = Math.max(0, revenueCents - liabilityCents);
  const entries = [
    ...(netCents > 0
      ? [
          {
            accountId: 'cash',
            direction: 'debit' as const,
            amountCents: netCents,
          },
          {
            accountId: 'custom_work',
            direction: 'credit' as const,
            amountCents: netCents,
          },
        ]
      : []),
    ...(liabilityCents > 0
      ? [
          {
            accountId: 'losses',
            direction: 'debit' as const,
            amountCents: liabilityCents,
          },
          {
            accountId: 'cash',
            direction: 'credit' as const,
            amountCents: liabilityCents,
          },
        ]
      : []),
  ];
  if (entries.length === 0) {
    return {
      state: withCustomJobs(state, {
        acceptedOfferIds: [...jobs.acceptedOfferIds, offerId],
        settled: jobs.settled,
      }),
      code: 'OK',
      data: {
        offerId,
        clientId: offer.clientId,
        rateCents: offer.rateCents,
        units: offer.units,
        ownerHours,
        revenueCents: 0,
        liabilityCents,
        netCents: 0,
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Custom job ${offerId} for ${offer.clientId}`,
    entries,
  );
  const settled: SettledCustomJob = {
    offerId,
    clientId: offer.clientId,
    revenueCents: netCents,
    ownerHours,
    settledYearIndex: state.clock.yearIndex,
    settledDay: state.clock.day,
  };
  return {
    state: withCustomJobs(
      {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      {
        acceptedOfferIds: [...jobs.acceptedOfferIds, offerId],
        settled: [...jobs.settled, settled],
      },
    ),
    code: 'OK',
    data: {
      offerId,
      clientId: offer.clientId,
      rateCents: offer.rateCents,
      units: offer.units,
      ownerHours,
      revenueCents: capped.incomeCents,
      liabilityCents,
      netCents,
      cappedCents: grossCents - capped.incomeCents,
    },
  };
}
