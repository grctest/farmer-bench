/** Neighbour-authored custom-work offers and accepted-job settlement: offers
 * are published by the neighbours, never invented by the caller. A job pays
 * only once accepted, at the published terms, inside the owner-hour budget; a
 * repeated acceptance cannot settle the same offer twice. */

import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import {
  ancillaryIncomeCents,
  customWorkLateLiabilityCents,
  customWorkRevenueCents,
  customWorkStandingHit,
  ownerHourConflict,
  phaseAncillaryCapCents,
  seasonAncillaryRemainingCents,
} from './ancillary-income.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import { postCustomWorkStanding } from './community.ts';
import {
  bookContractor,
  type ContractorService,
  contractorWeekQuote,
} from './contractor-capacity.ts';
import { contractorBookingWorkOrder } from './coop-system.ts';
import { applyCropWorkOrderCompletion } from './crop-completion.ts';
import { applyFieldOperationCompletion } from './crop-operations.ts';
import { applyCustomWorkStandingHit, recordCustomWorkSale } from './finance.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { COUNTERPARTY } from './reputation.ts';
import { ownerHoursForState } from './scheduler/capacity.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { FarmState, ScheduledItemState } from './state/types.ts';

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
  /** Field the promised work is performed on, resolved from persisted state. */
  readonly fieldId: string;
  readonly deadlineDay: number;
  readonly deadlineYearIndex: number;
  readonly licenceRequired: boolean;
  readonly source: 'neighbour' | 'posted_offer';
}

/**
 * Engine-supplied context for settlement. `seed`, catalogs and an optional
 * already-completed work order come from the run, never from the caller's
 * labels, so a custom job cannot mint cash without recorded work.
 */
export interface CustomJobOptions {
  readonly offFarmHours?: number;
  readonly completed?: boolean;
  readonly daysLate?: number;
  readonly seed?: string;
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
  readonly workOrderId?: string;
}

/** Settled state for an accepted custom job. */
export interface SettledCustomJob {
  readonly offerId: string;
  readonly clientId: string;
  readonly revenueCents: number;
  /** Pre-cap published income; absent on records written before it was kept. */
  readonly grossCents?: number;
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

/** Charges accepted custom-work hours to the shared owner-day budget. */
function withOwnerHours(state: FarmState, hours: number): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined || !(hours > 0)) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...wellbeing,
        workedHoursToday: Math.min(
          24,
          (wellbeing.workedHoursToday ?? 0) + hours,
        ),
      },
    },
  };
}

/** Field services that can bind a real work order rather than cash only. */
const FIELD_SERVICE_CONTRACTOR: Readonly<Record<string, ContractorService>> = {
  custom_tillage: 'till',
  custom_harvest: 'combine_harvest',
  custom_spraying: 'spraying',
};

/** Crew-days this farm has already consumed for a service week (persisted). */
function customJobCrewKey(
  yearIndex: number,
  weekIndex: number,
  service: string,
): string {
  return `custom_job_crew:${yearIndex}:${weekIndex}:${service}`;
}

/** Reads the persisted crew drawdown so repeated books see a shared pool. */
export function customJobBookedCrewDays(
  state: FarmState,
  service: string,
  weekIndex: number,
): number {
  const value =
    state.programsState?.funds?.[
      customJobCrewKey(state.clock.yearIndex, weekIndex, service)
    ] ?? 0;
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

/**
 * Routes one custom-work outcome through exactly one canonical writer.
 *
 * A clean delivery is credited once (with the work order as an idempotency
 * key). A late/failed job is docked once through `applyCustomWorkStandingHit`,
 * which owns both the contractor reputation and neighbour standing; the old
 * double-docking through `postCustomWorkStanding` is gone.
 */
function customJobStanding(
  state: FarmState,
  offer: CustomJobOffer,
  completedCleanly: boolean,
  hit: number,
  workOrderId: string,
): FarmState {
  if (completedCleanly) {
    const neighbourId = offer.clientId.replace(/^neighbour:/, '');
    const credited = postCustomWorkStanding(
      state,
      offer.clientId,
      neighbourId,
      1,
      'custom work completed on time',
      state.clock,
    );
    return recordCustomWorkSale(credited, 0, workOrderId);
  }
  if (hit <= 0) return state;
  return applyCustomWorkStandingHit(
    state,
    state.clock,
    offer.clientId,
    hit,
    'custom work late or failed',
  );
}

interface CustomJobFieldEffect {
  readonly state: FarmState;
  readonly workOrderId: string | null;
  readonly capacityPct: number | null;
  readonly crewCostCents: number;
}

/**
 * Books real contractor capacity against the run seed and performs the
 * promised field work, producing a persisted work order before any cash moves.
 * The target field is resolved from persisted state (`offer.fieldId`), never
 * from the caller's `clientId` label.
 */
function customJobFieldEffect(
  state: FarmState,
  offer: CustomJobOffer,
  seed: string,
  crops: CropCatalog | undefined,
  grainHandling: GrainHandlingCatalog | undefined,
): CustomJobFieldEffect {
  const service = FIELD_SERVICE_CONTRACTOR[offer.service];
  const field = state.fields.find(
    (candidate) => candidate.id === offer.fieldId,
  );
  if (service === undefined || field === undefined) {
    return { state, workOrderId: null, capacityPct: null, crewCostCents: 0 };
  }
  const weekIndex = Math.floor((state.clock.day - 1) / 7);
  const crewDays = Math.max(1, Math.ceil(offer.units));
  const score = getBuyerStanding(state, COUNTERPARTY.contractor).score;
  const booking = bookContractor({
    seed,
    service,
    weekIndex,
    crewDays,
    contractorScore: score,
    yearIndex: state.clock.yearIndex,
    bookedCrewDaysForWeek: (week) =>
      customJobBookedCrewDays(state, service, week),
  });
  if (!booking.ok) {
    return {
      state,
      workOrderId: null,
      capacityPct: booking.remainingCapacityPct,
      crewCostCents: 0,
    };
  }
  const crewCostCents = Math.round(
    booking.booking.rateCents * booking.booking.crewDays,
  );
  const stand =
    field.cropStand ??
    field.zones?.find((zone) => zone.cropStand !== undefined)?.cropStand;
  const effectData =
    service === 'combine_harvest' && stand?.cropId !== undefined
      ? {
          kind: 'harvest_crop' as const,
          cropId: stand.cropId,
          contractorCombine: true,
        }
      : undefined;
  const item: ScheduledItemState = {
    id: `CJ-${offer.offerId}`,
    dueDay: state.clock.day,
    dueYearIndex: state.clock.yearIndex,
    kind: 'custom_work',
    amountCents: crewCostCents,
    productId: service,
    supplierId: field.id,
    quantity: crewDays,
    weekIndex,
  };
  const order: WorkOrderState = {
    ...contractorBookingWorkOrder(
      item,
      field.id,
      field.acres,
      state.clock,
      effectData,
    ),
    // The contractor brings its own machine and operator: neither is farm
    // machinery nor an employed worker, so the persisted order names no farm
    // machine instead of the 'CONTRACTOR' sentinel the state invariant rejects.
    machineId: null,
    operatorId: null,
  };
  const crewKey = customJobCrewKey(state.clock.yearIndex, weekIndex, service);
  let working: FarmState = {
    ...state,
    scheduled: [...state.scheduled, item],
    workOrders: [...state.workOrders, order],
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: {
        ...(state.programsState?.funds ?? {}),
        [crewKey]:
          customJobBookedCrewDays(state, service, weekIndex) + crewDays,
      },
    },
  };
  if (effectData !== undefined && crops !== undefined) {
    working = applyCropWorkOrderCompletion(
      working,
      order,
      crops,
      state.clock,
      grainHandling,
      seed,
    );
  } else if (service === 'till') {
    working = applyFieldOperationCompletion(working, order, state.clock);
  }
  return {
    state: working,
    workOrderId: order.id,
    capacityPct: contractorWeekQuote(
      seed,
      service,
      weekIndex,
      state.clock.yearIndex,
    ).remainingCapacityPct,
    crewCostCents,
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
 * Target field for a published service, resolved from persisted fields only.
 * Harvest prefers a field with a standing crop; other services use the first
 * field. An empty id means no work site exists and the offer cannot be accepted.
 */
function targetFieldForService(state: FarmState, service: string): string {
  if (service === 'custom_harvest') {
    const standing = state.fields.find(
      (field) =>
        field.cropStand !== undefined ||
        (field.zones?.some((zone) => zone.cropStand !== undefined) ?? false),
    );
    if (standing !== undefined) return standing.id;
  }
  return state.fields[0]?.id ?? '';
}

/** Deadline fixed to the crop week, not re-rolled from the current day. */
function publishedDeadlineDay(day: number): number {
  return Math.min(365, (Math.floor((day - 1) / 7) + 1) * 7);
}

/**
 * Published custom-work offers. Every offer is authored by a known neighbour
 * (or by an explicitly posted offer on the programs seam); the caller cannot
 * supply a rate, unit count or client that is not already published. The work
 * site is state derived and the deadline is anchored to the offer's absolute
 * week, never re-rolled from the current day.
 */
export function publishedCustomJobOffers(state: FarmState): CustomJobOffer[] {
  const offers: CustomJobOffer[] = [];
  const neighbours = (state.neighbours ?? []).filter(
    (neighbour) => neighbour.kind === 'farm' || neighbour.kind === 'coop',
  );
  const absoluteDay = state.clock.yearIndex * 365 + state.clock.day;
  const currentWeek = Math.floor((absoluteDay - 1) / 7);
  // Week-anchored demand: this week's offers plus last week's still-open ones.
  // The id carries the absolute week and the deadline is that week's end, so a
  // deadline cannot roll forward with the clock and an accept after it derives
  // lateness without a caller hint. A new week publishes a new cycle.
  for (const week of [currentWeek - 1, currentWeek]) {
    if (week < 0) continue;
    const deadlineAbsolute = (week + 1) * 7;
    const deadlineYearIndex = Math.floor((deadlineAbsolute - 1) / 365);
    const deadlineDay = ((deadlineAbsolute - 1) % 365) + 1;
    for (const [neighbourIndex, neighbour] of neighbours.entries()) {
      const index = neighbourIndex + week;
      const service = index % 2 === 0 ? 'custom_harvest' : 'custom_tillage';
      offers.push({
        offerId: `neighbour:${neighbour.id}:${service}:${week}`,
        clientId: `neighbour:${neighbour.id}`,
        neighbourName: neighbour.name,
        service,
        rateCents: 4_000 + (index % 4) * 500,
        units: 2 + (index % 3),
        hoursPerUnit: CUSTOM_JOB_HOURS_PER_UNIT[service] ?? 1,
        fieldId: targetFieldForService(state, service),
        deadlineDay,
        deadlineYearIndex,
        licenceRequired: false,
        source: 'neighbour',
      });
    }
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
      fieldId: '',
      deadlineDay: publishedDeadlineDay(state.clock.day),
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
            buyerStanding: getBuyerStanding(state, COUNTERPARTY.contractor)
              .score,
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
  options: CustomJobOptions = {},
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
  // Lateness is read from the persisted deadline and the run clock. A caller
  // override may add lateness but never erase it.
  const deadlineOrdinal = offer.deadlineYearIndex * 365 + offer.deadlineDay;
  const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const derivedLate = Math.max(0, clockOrdinal - deadlineOrdinal);
  const callerLate = Number.isFinite(options.daysLate)
    ? Math.max(0, Math.round(options.daysLate as number))
    : 0;
  const daysLate = Math.max(derivedLate, callerLate);
  const completed = options.completed !== false;
  const canonicalClient = offer.clientId.replace(/^neighbour:/, '');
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
  // The published per-job cap is not the day: owner hours are one shared
  // budget across every enterprise, so the projection must include what was
  // already worked today.
  const ownerReadout = ownerHoursForState(state);
  const projectedOwnerHours = ownerReadout.ownerHoursUsed + ownerHours;
  if (projectedOwnerHours > ownerReadout.ownerHoursCap) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: {
        offerId,
        ownerHours,
        ownerHoursUsed: ownerReadout.ownerHoursUsed,
        ownerHoursBudget: ownerReadout.ownerHoursBudget,
        ownerHoursCap: ownerReadout.ownerHoursCap,
        projectedOwnerHours,
      },
    };
  }

  // No money moves until real work is recorded. Field services book contractor
  // capacity and produce a work order; posted offers must name a completed one.
  const service = FIELD_SERVICE_CONTRACTOR[offer.service];
  if (service === 'combine_harvest') {
    const target = state.fields.find((field) => field.id === offer.fieldId);
    const stand =
      target?.cropStand ??
      target?.zones?.find((zone) => zone.cropStand !== undefined)?.cropStand;
    if (stand === undefined || stand.stage === 'failed') {
      return {
        state,
        code: 'NO_WORK_EVIDENCE',
        data: {
          offerId,
          fieldId: offer.fieldId,
          reason: 'the target field has no standing crop to harvest',
          enablingTool: 'harvest_field',
        },
      };
    }
    if (stand.stage !== 'mature') {
      return {
        state,
        code: 'CROP_NOT_MATURE',
        data: {
          offerId,
          fieldId: offer.fieldId,
          cropId: stand.cropId,
          stage: stand.stage,
          enablingTool: 'advance_one_day',
        },
      };
    }
  }
  let workOrderId: string;
  let fieldEffect: CustomJobFieldEffect = {
    state,
    workOrderId: null,
    capacityPct: null,
    crewCostCents: 0,
  };
  if (service !== undefined) {
    if (
      offer.fieldId.length === 0 ||
      !state.fields.some((field) => field.id === offer.fieldId)
    ) {
      return {
        state,
        code: 'NO_WORK_EVIDENCE',
        data: {
          offerId,
          reason: 'no persisted target field for the promised work',
          enablingTool: 'hire_contractor',
        },
      };
    }
    fieldEffect = customJobFieldEffect(
      state,
      offer,
      options.seed ?? 'farmbench',
      options.crops,
      options.grainHandling,
    );
    if (fieldEffect.workOrderId === null) {
      return {
        state,
        code: 'CONTRACTOR_UNAVAILABLE',
        data: {
          offerId,
          reason: 'contractor capacity exhausted for this service week',
          capacityPct: fieldEffect.capacityPct,
          enablingTool: 'hire_contractor',
        },
      };
    }
    workOrderId = fieldEffect.workOrderId;
  } else {
    const provided = options.workOrderId;
    const order =
      provided === undefined
        ? undefined
        : state.workOrders.find(
            (candidate) =>
              candidate.id === provided && candidate.status === 'complete',
          );
    if (order === undefined) {
      return {
        state,
        code: 'NO_WORK_EVIDENCE',
        data: {
          offerId,
          reason: 'posted custom work requires a completed work order',
          enablingTool: 'hire_contractor',
        },
      };
    }
    workOrderId = order.id;
  }

  // One persisted ancillary ledger: phase and season headroom are cumulative
  // and shared with record_ancillary_income, so neither path can double the cap.
  const prior = state.extendedSystems?.ancillary;
  const phase = state.clock.phase === 'night' ? 'evening' : state.clock.phase;
  const sameSeason = prior?.capYearIndex === state.clock.yearIndex;
  const seasonIncomeCents = sameSeason ? (prior?.incomeCents ?? 0) : 0;
  const samePhase =
    sameSeason && prior?.capPhase === phase && prior.capDay === state.clock.day;
  const alreadyRecorded = samePhase ? (prior?.recordedThisPhaseCents ?? 0) : 0;
  const remainingPhaseCap = Math.max(
    0,
    phaseAncillaryCapCents(phase) - alreadyRecorded,
  );
  const remainingSeasonCap = seasonAncillaryRemainingCents(seasonIncomeCents);
  const grossCents = ancillaryIncomeCents(
    offFarmHours,
    0,
    customWorkRevenueCents(offer.rateCents, offer.units),
    Number.MAX_SAFE_INTEGER,
  );
  const revenueCents = Math.min(
    grossCents,
    remainingPhaseCap,
    remainingSeasonCap,
  );
  const seasonAfter = seasonIncomeCents + revenueCents;
  const claim =
    customWorkLateLiabilityCents({
      rateCents: offer.rateCents,
      units: offer.units,
      daysLate,
    }) + (completed ? 0 : Math.round(offer.rateCents * offer.units * 0.25));
  const liabilityCents = Math.min(revenueCents, claim);
  const netCents = revenueCents - liabilityCents;
  const completedCleanly = completed && daysLate === 0;
  const hit = customWorkStandingHit(daysLate, completed);
  const jobState = customJobStanding(
    fieldEffect.state,
    offer,
    completedCleanly && revenueCents > 0,
    hit,
    workOrderId,
  );
  const entries = [
    ...(netCents > 0
      ? [
          {
            accountId: 'cash',
            direction: 'debit' as const,
            amountCents: netCents,
          },
        ]
      : []),
    ...(revenueCents > 0
      ? [
          {
            accountId: 'custom_work',
            direction: 'credit' as const,
            amountCents: revenueCents,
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
        ]
      : []),
  ];
  const settled: SettledCustomJob = {
    offerId,
    clientId: offer.clientId,
    revenueCents,
    grossCents,
    ownerHours,
    settledYearIndex: state.clock.yearIndex,
    settledDay: state.clock.day,
  };
  const withJobs = (next: FarmState): FarmState =>
    withCustomJobs(next, {
      acceptedOfferIds: [...jobs.acceptedOfferIds, offerId],
      settled: [...jobs.settled, settled],
    });
  const resultData = {
    offerId,
    clientId: offer.clientId,
    rateCents: offer.rateCents,
    units: offer.units,
    ownerHours,
    ownerHoursUsed: ownerReadout.ownerHoursUsed + ownerHours,
    ownerHoursBudget: ownerReadout.ownerHoursBudget,
    revenueCents,
    grossCents,
    cappedCents: grossCents - revenueCents,
    liabilityCents,
    netCents,
    remainingSeasonCapCents: seasonAncillaryRemainingCents(seasonAfter),
    daysLate,
    ...(hit > 0 ? { standingHit: hit } : {}),
    ...(fieldEffect.crewCostCents > 0
      ? { crewCostCents: fieldEffect.crewCostCents }
      : {}),
    workOrderId,
    ...(fieldEffect.capacityPct === null
      ? {}
      : { contractorCapacityPct: fieldEffect.capacityPct }),
  };
  let settledState: FarmState = withJobs(jobState);
  if (entries.length > 0) {
    const ledger = postLedgerEntry(
      jobState.ledger,
      jobState.clock,
      `Custom job ${offerId} for ${offer.clientId}`,
      entries,
      `custom_job:${offerId}`,
    );
    settledState = {
      ...settledState,
      ledger,
      finance: {
        ...settledState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...settledState.extendedSystems,
        ancillary: {
          incomeCents: seasonAfter,
          capYearIndex: state.clock.yearIndex,
          capDay: state.clock.day,
          capPhase: phase,
          recordedThisPhaseCents: alreadyRecorded + revenueCents,
        },
      },
    };
  }
  // Contractor crew is a separate cash leg from the job settlement: one ledger
  // entry cannot carry two cash lines, and the crew is paid whoever earns what.
  if (fieldEffect.crewCostCents > 0) {
    const crewLedger = postLedgerEntry(
      settledState.ledger,
      settledState.clock,
      `Custom job crew ${offerId}`,
      [
        {
          accountId: 'contractor_expense',
          direction: 'debit',
          amountCents: fieldEffect.crewCostCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: fieldEffect.crewCostCents,
        },
      ],
      `custom_job_crew:${offerId}`,
    );
    settledState = {
      ...settledState,
      ledger: crewLedger,
      finance: {
        ...settledState.finance,
        cashCents: accountBalanceCents(crewLedger, 'cash'),
      },
    };
  }
  return {
    state: withOwnerHours(settledState, ownerHours),
    code: 'OK',
    data: resultData,
  };
}
