/** Neighbour-authored custom-work offers and accepted-job settlement: offers
 * are published by the neighbours, never invented by the caller. A job pays
 * only once accepted, at the published terms, inside the owner-hour budget; a
 * repeated acceptance cannot settle the same offer twice. */

import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import {
  ancillaryDominanceVerdict,
  ancillaryIncomeCents,
  customWorkLateLiabilityCents,
  customWorkRevenueCents,
  customWorkStandingHit,
  ownerHourConflict,
  phaseAncillaryCapCents,
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from './ancillary-income.ts';
import { getBuyerStanding } from './buyer-standing.ts';
import { postCustomWorkStanding } from './community.ts';
import { npcContractorSharePct } from './competitor-arena.ts';
import {
  BASE_RATE_CENTS,
  bookContractor,
  bookedCrewDaysForWeek,
  type ContractorService,
  contractorAdjustedRemainingPct,
  contractorWeekQuote,
} from './contractor-capacity.ts';
import { contractorBookingWorkOrder } from './coop-system.ts';
import {
  applyCustomWorkStandingHit,
  completedHarvestWorkEvidence,
  isCustomWorkSettled,
  postCustomWorkLateLiability,
  recordCustomWorkSale,
} from './finance.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  applyMachineWear,
  fuelBurnAgainstReserve,
  machineFuelBurnL,
} from './machinery.ts';
import { COUNTERPARTY } from './reputation.ts';
import { ownerHoursForState } from './scheduler/capacity.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { MachineState } from './state/land-state.ts';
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

/**
 * Offered units one contractor crew-day absorbs. Two units per crew-day keeps
 * a contract's crew cost below its published value so a phase-capped job is
 * not automatically loss-making.
 */
export const CUSTOM_JOB_UNITS_PER_CREW_DAY = 2;

/** Published margin the neighbour rate carries above the engine base cost. */
export const CUSTOM_JOB_MARGIN_PCT = 35;

/** Authoritative posted-offer terms: engine-derived, never caller-authored. */
export const CUSTOM_JOB_POSTED_RATE_CENTS = Math.round(
  BASE_RATE_CENTS.till * (1 + CUSTOM_JOB_MARGIN_PCT / 100),
);
export const CUSTOM_JOB_POSTED_UNITS = 1;

/** Published diesel price used when the operator's own machine does the work. */
export const CUSTOM_JOB_DIESEL_CENTS_PER_L = 120;

/** Lowest neighbour standing that still publishes work. */
export const CUSTOM_JOB_MIN_STANDING = 20;

/** Standing -> rate multiplier band (0.85 at standing 0, 1.35 at standing 100). */
export const CUSTOM_JOB_STANDING_MULTIPLIER_BASE = 0.85;
export const CUSTOM_JOB_STANDING_MULTIPLIER_SPAN = 0.5;

/** Machine operating hours per offered unit (separate from owner hours). */
export const CUSTOM_JOB_MACHINE_HOURS_PER_UNIT: Readonly<
  Record<string, number>
> = {
  custom_harvest: 0.25,
  custom_tillage: 0.5,
  custom_spraying: 0.1,
  custom_work: 0.25,
};

/** Machine capability a custom service needs from the operator's own fleet. */
export const CUSTOM_JOB_MACHINE_CAPABILITY: Readonly<Record<string, string>> = {
  combine_harvest: 'harvest',
  till: 'till',
  spraying: 'spray',
};

/** Minimal catalog shape needed to pick a qualified owned machine. */
export interface CustomJobEquipmentRow {
  readonly id: string;
  readonly capabilities: readonly string[];
  readonly fuel_l_per_hour?: number | null;
}

/** One neighbour-authored, published custom-work offer. */
export interface CustomJobOffer {
  readonly offerId: string;
  readonly clientId: string;
  readonly neighbourName: string;
  readonly service: string;
  readonly rateCents: number;
  readonly units: number;
  readonly hoursPerUnit: number;
  /** Neighbour work site the promised work is performed on, never operator land. */
  readonly fieldId: string;
  /** Published acreage of the neighbour work site. */
  readonly siteAcres: number;
  readonly siteCropId?: string;
  /** Neighbour stand state: `mature` is harvestable, `harvested` is not. */
  readonly siteStandStage: 'mature' | 'harvested';
  readonly deadlineDay: number;
  readonly deadlineYearIndex: number;
  readonly licenceRequired: boolean;
  readonly source: 'neighbour' | 'posted_offer';
}

/** One persisted neighbour-side work site, keyed to the neighbour client. */
export interface NeighbourWorkSite {
  readonly siteId: string;
  readonly clientId: string;
  readonly acres: number;
  readonly cropId?: string;
  readonly stage?: 'mature' | 'harvested';
  readonly lastService?: string;
  readonly lastServiceOfferId?: string;
  readonly lastServicedYearIndex?: number;
  readonly lastServicedDay?: number;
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
  /** Equipment catalog rows used to pick a qualified owned machine. */
  readonly equipment?: readonly CustomJobEquipmentRow[];
}

/** Settled state for an accepted custom job. */
export interface SettledCustomJob {
  readonly offerId: string;
  readonly clientId: string;
  /** Realised revenue after phase/season caps, before late liability. */
  readonly revenueCents: number;
  /** Pre-cap published income; absent on records written before it was kept. */
  readonly grossCents?: number;
  /** Late/failure liability claimed against the revenue. */
  readonly liabilityCents?: number;
  /** Cash leg of the settlement (revenue minus liability), clearly named. */
  readonly netCents?: number;
  readonly ownerHours: number;
  readonly settledYearIndex: number;
  readonly settledDay: number;
}

/** Persistent seam for accepted custom jobs. */
export interface CustomJobMarketState {
  readonly acceptedOfferIds: readonly string[];
  readonly settled: readonly SettledCustomJob[];
  /** Neighbour-side work sites the operator actually serviced. */
  readonly sites?: readonly NeighbourWorkSite[];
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
      sites: [],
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
  readonly fuelCents: number;
  readonly wearCents: number;
  readonly fuelBurnL: number;
  readonly basis: 'own_machine' | 'contractor' | 'none';
  readonly machineId: string | null;
  readonly failureCode?: string;
  readonly failureData?: Record<string, unknown>;
}

/** Empty effect: no work order, no cost, no movement. */
function noFieldEffect(
  state: FarmState,
  extra: Partial<CustomJobFieldEffect> = {},
): CustomJobFieldEffect {
  return {
    state,
    workOrderId: null,
    capacityPct: null,
    crewCostCents: 0,
    fuelCents: 0,
    wearCents: 0,
    fuelBurnL: 0,
    basis: 'none',
    machineId: null,
    ...extra,
  };
}

/** Site id for one neighbour's work site (never an operator field). */
export function neighbourSiteId(neighbourId: string): string {
  return `neighbour-site:${neighbourId}`;
}

/** Resolves the persisted neighbour work site for one client, if any. */
export function neighbourWorkSite(
  state: FarmState,
  clientId: string,
): NeighbourWorkSite | undefined {
  const persisted = (state.extendedSystems?.customJobMarket?.sites ?? []).find(
    (site) => site.clientId === clientId,
  );
  if (persisted !== undefined) return persisted;
  const neighbourId = clientId.replace(/^neighbour:/, '');
  const neighbour = (state.neighbours ?? []).find(
    (candidate) => candidate.id === neighbourId,
  );
  if (neighbour === undefined) return undefined;
  return {
    siteId: neighbourSiteId(neighbourId),
    clientId,
    acres: Math.max(1, neighbour.acres),
    ...(neighbour.cropId === undefined ? {} : { cropId: neighbour.cropId }),
  };
}

function withWorkSite(state: FarmState, site: NeighbourWorkSite): FarmState {
  const jobs = customJobsFor(state);
  const sites = jobs.sites ?? [];
  const exists = sites.some((candidate) => candidate.siteId === site.siteId);
  return withCustomJobs(state, {
    ...jobs,
    sites: exists
      ? sites.map((candidate) =>
          candidate.siteId === site.siteId ? site : candidate,
        )
      : [...sites, site],
  });
}

/** Picks the operator's own qualified machine for a service, if one is ready. */
export function selectOwnCustomJobMachine(
  state: FarmState,
  capability: string,
  equipment: readonly CustomJobEquipmentRow[] | undefined,
):
  | { readonly machine: MachineState; readonly row?: CustomJobEquipmentRow }
  | undefined {
  if (equipment === undefined || equipment.length === 0) return undefined;
  const rows = new Map(equipment.map((row) => [row.id, row]));
  for (const machine of state.machinery.machines) {
    if (machine.outOfService === true || machine.condition <= 0) continue;
    if (
      machine.leased === true &&
      machine.leaseExpiryYearIndex !== undefined &&
      machine.leaseExpiryDay !== undefined &&
      (machine.leaseExpiryYearIndex < state.clock.yearIndex ||
        (machine.leaseExpiryYearIndex === state.clock.yearIndex &&
          machine.leaseExpiryDay <= state.clock.day))
    ) {
      continue;
    }
    const row =
      machine.equipmentId === undefined
        ? undefined
        : rows.get(machine.equipmentId);
    if (row === undefined || !row.capabilities.includes(capability)) continue;
    return { machine, row };
  }
  return undefined;
}

/**
 * Performs the promised neighbour work on the neighbour's own site and books a
 * work order before any cash moves. The operator's fleet is used when a
 * qualified machine is ready; otherwise regional contractor capacity is booked
 * as the cost leg. Never mutates the operator's own fields or inventory.
 */
function customJobFieldEffect(
  state: FarmState,
  offer: CustomJobOffer,
  seed: string,
  equipment: readonly CustomJobEquipmentRow[] | undefined,
): CustomJobFieldEffect {
  const service = FIELD_SERVICE_CONTRACTOR[offer.service];
  const site = neighbourWorkSite(state, offer.clientId);
  if (service === undefined || site === undefined) {
    return noFieldEffect(state);
  }
  const weekIndex = Math.floor((state.clock.day - 1) / 7);
  const crewDays = Math.max(
    1,
    Math.ceil(offer.units / CUSTOM_JOB_UNITS_PER_CREW_DAY),
  );
  let working: FarmState = state;
  let machineId: string | null = null;
  let operatorId: string | null = null;
  let crewCostCents = 0;
  let fuelCents = 0;
  let wearCents = 0;
  let fuelBurnL = 0;
  let capacityPct: number | null = null;
  let basis: 'own_machine' | 'contractor' = 'contractor';
  const capability = CUSTOM_JOB_MACHINE_CAPABILITY[service];
  const own = selectOwnCustomJobMachine(state, capability, equipment);
  if (own !== undefined) {
    const hours = Math.max(
      0.1,
      Math.round(
        offer.units *
          (CUSTOM_JOB_MACHINE_HOURS_PER_UNIT[offer.service] ?? 0.25) *
          100,
      ) / 100,
    );
    const fuelRate = own.row?.fuel_l_per_hour ?? 8;
    fuelBurnL = machineFuelBurnL(hours, fuelRate);
    let fuelTankL = own.machine.fuelTankL;
    if (fuelTankL !== undefined) {
      const draw = fuelBurnAgainstReserve(fuelTankL, fuelBurnL);
      if (draw.dry) {
        return noFieldEffect(state, {
          failureCode: 'FUEL_EMPTY',
          failureData: {
            offerId: offer.offerId,
            machineId: own.machine.machineId,
            fuelTankL,
            requiredL: fuelBurnL,
            enablingTool: 'refuel',
          },
        });
      }
      fuelTankL = fuelTankL - draw.appliedBurnL;
    }
    const worn = applyMachineWear(own.machine, {
      hours,
      wearFactor: 0.5,
    });
    const updated: MachineState = {
      ...worn,
      ...(fuelTankL === undefined ? {} : { fuelTankL }),
    };
    working = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === own.machine.machineId ? updated : candidate,
        ),
      },
    };
    fuelCents = Math.round(fuelBurnL * CUSTOM_JOB_DIESEL_CENTS_PER_L);
    wearCents = Math.max(
      0,
      Math.round((own.machine.condition - worn.condition) * 100),
    );
    machineId = own.machine.machineId;
    operatorId = 'W-owner';
    basis = 'own_machine';
  } else {
    const score = getBuyerStanding(state, COUNTERPARTY.contractor).score;
    const npcShare = npcContractorSharePct(
      state.competitors,
      state.contractorCapacityPct ?? 100,
    );
    const booking = bookContractor({
      seed,
      service,
      weekIndex,
      crewDays,
      contractorScore: score,
      npcBookedSharePct: npcShare,
      yearIndex: state.clock.yearIndex,
      bookedCrewDaysForWeek: (week) =>
        bookedCrewDaysForWeek(state, service, week, state.clock.yearIndex),
    });
    if (!booking.ok) {
      return noFieldEffect(state, {
        capacityPct: booking.remainingCapacityPct,
      });
    }
    crewCostCents = Math.round(
      booking.booking.rateCents * booking.booking.crewDays,
    );
    capacityPct = contractorAdjustedRemainingPct(
      contractorWeekQuote(seed, service, weekIndex, state.clock.yearIndex),
      {
        bookedCrewDays: bookedCrewDaysForWeek(
          state,
          service,
          weekIndex,
          state.clock.yearIndex,
        ),
        contractorScore: score,
        npcBookedSharePct: npcShare,
      },
    );
    const crewKey = customJobCrewKey(state.clock.yearIndex, weekIndex, service);
    working = {
      ...working,
      programsState: {
        applications: working.programsState?.applications ?? [],
        funds: {
          ...(working.programsState?.funds ?? {}),
          [crewKey]:
            customJobBookedCrewDays(state, service, weekIndex) + crewDays,
        },
      },
    };
  }
  const effectData =
    service === 'combine_harvest'
      ? {
          kind: 'harvest_crop' as const,
          cropId: site.cropId ?? 'corn',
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
    supplierId: site.siteId,
    quantity: crewDays,
    weekIndex,
  };
  const order: WorkOrderState = {
    ...contractorBookingWorkOrder(
      item,
      site.siteId,
      site.acres,
      state.clock,
      effectData,
    ),
    machineId,
    operatorId,
  };
  const serviced: NeighbourWorkSite = {
    ...site,
    lastService: service,
    lastServiceOfferId: offer.offerId,
    lastServicedYearIndex: state.clock.yearIndex,
    lastServicedDay: state.clock.day,
    ...(service === 'combine_harvest' ? { stage: 'harvested' as const } : {}),
  };
  working = withWorkSite(
    {
      ...working,
      workOrders: [...working.workOrders, order],
    },
    serviced,
  );
  return {
    state: working,
    workOrderId: order.id,
    capacityPct,
    crewCostCents,
    fuelCents,
    wearCents,
    fuelBurnL,
    basis,
    machineId,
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

/** Standing -> rate multiplier, clamped to the published band. */
export function customJobStandingMultiplier(standing: number): number {
  const clamped = Math.max(0, Math.min(100, standing));
  return (
    Math.round(
      (CUSTOM_JOB_STANDING_MULTIPLIER_BASE +
        (clamped / 100) * CUSTOM_JOB_STANDING_MULTIPLIER_SPAN) *
        1000,
    ) / 1000
  );
}

/** Published neighbour rate: engine base cost plus margin, standing-scaled. */
function publishedNeighbourRateCents(
  service: string,
  standing: number,
): number {
  const base =
    service === 'custom_harvest'
      ? BASE_RATE_CENTS.combine_harvest
      : BASE_RATE_CENTS.till;
  return Math.max(
    1,
    Math.round(
      base *
        (1 + CUSTOM_JOB_MARGIN_PCT / 100) *
        customJobStandingMultiplier(standing),
    ),
  );
}

/** Deadline fixed to the crop week, not re-rolled from the current day. */
export function publishedDeadlineDay(day: number): number {
  return Math.min(365, (Math.floor((day - 1) / 7) + 1) * 7);
}

/** Programs applications key that persists a posted offer's deadline. */
export function postedOfferDeadlineKey(
  offerId: string,
  yearIndex: number,
  deadlineDay: number,
): string {
  return `custom_offer_deadline:${offerId}:${yearIndex}:${deadlineDay}`;
}

/** Programs applications key that persists a posted offer's neighbour client. */
export function postedOfferClientKey(
  offerId: string,
  canonicalNeighbourId: string,
): string {
  return `custom_offer_client:${offerId}:${canonicalNeighbourId}`;
}

/** Reads the persisted neighbour clients for offers written by `post_custom_offer`. */
function postedOfferClients(state: FarmState): ReadonlyMap<string, string> {
  const clients = new Map<string, string>();
  for (const entry of state.programsState?.applications ?? []) {
    if (!entry.startsWith('custom_offer_client:')) continue;
    const parts = entry.split(':');
    if (parts.length !== 3) continue;
    const offerKey = parts[1];
    const client = parts[2];
    if (offerKey === undefined || client === undefined || client === '') {
      continue;
    }
    clients.set(offerKey, client);
  }
  return clients;
}

/** Reads the persisted deadlines for offers written by `post_custom_offer`. */
function postedOfferDeadlines(
  state: FarmState,
): ReadonlyMap<
  string,
  { readonly deadlineYearIndex: number; readonly deadlineDay: number }
> {
  const deadlines = new Map<
    string,
    { readonly deadlineYearIndex: number; readonly deadlineDay: number }
  >();
  for (const entry of state.programsState?.applications ?? []) {
    if (!entry.startsWith('custom_offer_deadline:')) continue;
    const parts = entry.split(':');
    if (parts.length !== 4) continue;
    const offerKey = parts[1];
    const deadlineYearIndex = Number(parts[2]);
    const deadlineDay = Number(parts[3]);
    if (
      offerKey === undefined ||
      !Number.isSafeInteger(deadlineYearIndex) ||
      deadlineYearIndex < 0 ||
      !Number.isSafeInteger(deadlineDay) ||
      deadlineDay < 1 ||
      deadlineDay > 365
    ) {
      continue;
    }
    deadlines.set(offerKey, { deadlineYearIndex, deadlineDay });
  }
  return deadlines;
}

/** Services a neighbour may publish in weekly rotation. */
const NEIGHBOUR_SERVICES = [
  'custom_harvest',
  'custom_tillage',
  'custom_spraying',
] as const;

/**
 * Published custom-work offers. Every offer is authored by a known neighbour
 * (or by an explicitly posted offer on the programs seam); the caller cannot
 * supply a rate, unit count or client that is not already published. Each
 * neighbour offer points at a neighbour-side work site, never at operator
 * land, and the deadline is anchored to the offer's absolute week.
 */
export function publishedCustomJobOffers(state: FarmState): CustomJobOffer[] {
  const offers: CustomJobOffer[] = [];
  const seenOfferIds = new Set<string>();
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
      const standing = neighbour.standing ?? 50;
      if (standing < CUSTOM_JOB_MIN_STANDING) continue;
      const index = neighbourIndex + week;
      const service = NEIGHBOUR_SERVICES[index % NEIGHBOUR_SERVICES.length];
      const offerId = `neighbour:${neighbour.id}:${service}:${week}`;
      const clientId = `neighbour:${neighbour.id}`;
      const site = neighbourWorkSite(state, clientId);
      const harvestedSite =
        site?.stage === 'harvested' && site.lastServiceOfferId === offerId;
      seenOfferIds.add(offerId);
      offers.push({
        offerId,
        clientId,
        neighbourName: neighbour.name,
        service,
        rateCents: publishedNeighbourRateCents(service, standing),
        units: 1 + (index % 2),
        hoursPerUnit: CUSTOM_JOB_HOURS_PER_UNIT[service] ?? 1,
        fieldId: site?.siteId ?? neighbourSiteId(neighbour.id),
        siteAcres: Math.max(1, site?.acres ?? neighbour.acres),
        ...(site?.cropId === undefined ? {} : { siteCropId: site.cropId }),
        siteStandStage: harvestedSite ? 'harvested' : 'mature',
        deadlineDay,
        deadlineYearIndex,
        licenceRequired: false,
        source: 'neighbour',
      });
    }
  }
  const deadlines = postedOfferDeadlines(state);
  const clients = postedOfferClients(state);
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
    // One live term set per offer id: a re-posted id never duplicates the list.
    if (seenOfferIds.has(offerKey)) continue;
    seenOfferIds.add(offerKey);
    const persistedDeadline = deadlines.get(offerKey);
    const persistedClient = clients.get(offerKey);
    offers.push({
      offerId: offerKey,
      clientId: `neighbour:${persistedClient ?? offerKey}`,
      neighbourName: persistedClient ?? offerKey,
      service: 'custom_work',
      rateCents,
      units,
      hoursPerUnit: CUSTOM_JOB_HOURS_PER_UNIT['custom_work'] ?? 1,
      fieldId: '',
      siteAcres: 1,
      siteStandStage: 'mature',
      deadlineDay:
        persistedDeadline?.deadlineDay ?? publishedDeadlineDay(state.clock.day),
      deadlineYearIndex:
        persistedDeadline?.deadlineYearIndex ?? state.clock.yearIndex,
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
  const phase = state.clock.phase === 'night' ? 'evening' : state.clock.phase;
  const prior = state.extendedSystems?.ancillary;
  const sameSeason = prior?.capYearIndex === state.clock.yearIndex;
  const seasonIncomeCents = sameSeason ? (prior?.incomeCents ?? 0) : 0;
  const samePhase =
    sameSeason && prior?.capPhase === phase && prior.capDay === state.clock.day;
  const alreadyRecorded = samePhase ? (prior?.recordedThisPhaseCents ?? 0) : 0;
  const phaseCapCents = phaseAncillaryCapCents(phase);
  const headroom = {
    phase,
    phaseCapCents,
    remainingPhaseCapCents: Math.max(0, phaseCapCents - alreadyRecorded),
    seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
    remainingSeasonCapCents: seasonAncillaryRemainingCents(seasonIncomeCents),
  };
  if (offerId.length > 0) {
    const offer = offers.find((candidate) => candidate.offerId === offerId);
    if (offer === undefined) {
      return { code: 'NO_OFFER', data: { offerId, offers } };
    }
    const deadlineOrdinal = offer.deadlineYearIndex * 365 + offer.deadlineDay;
    const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const daysLate = Math.max(0, clockOrdinal - deadlineOrdinal);
    return {
      code: 'OK',
      data: {
        offer,
        ownerHours: customJobOwnerHours(offer),
        accepted: customJobsFor(state).acceptedOfferIds.includes(offerId),
        buyerStanding: getBuyerStanding(state, COUNTERPARTY.contractor).score,
        daysLate,
        lateLiabilityCents: customWorkLateLiabilityCents({
          rateCents: offer.rateCents,
          units: offer.units,
          daysLate,
        }),
        ...headroom,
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
      ...headroom,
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
  // The identical dominance guard the other ancillary outlet publishes: an
  // exhausted phase or season ceiling blocks a clean job before any work order
  // or ledger entry is created instead of quietly settling it for zero.
  const dominanceVerdict = ancillaryDominanceVerdict(
    grossCents,
    phase,
    alreadyRecorded,
    seasonIncomeCents,
  );
  const dominanceTripped = dominanceVerdict.tripped;
  const dominanceBlocked = dominanceVerdict.blocked;
  const dominanceReason = dominanceVerdict.reason;
  if (dominanceBlocked && completed && daysLate === 0) {
    return {
      state,
      code: 'ANCILLARY_DOMINANCE',
      data: {
        offerId,
        grossCents,
        revenueCents: 0,
        settlement: 'blocked_by_cap',
        dominanceTripped,
        dominanceBlocked,
        dominanceReason,
        phaseCapCents: phaseAncillaryCapCents(phase),
        remainingPhaseCapCents: 0,
        seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
        remainingSeasonCapCents: remainingSeasonCap,
        enablingTool: 'end_phase',
      },
    };
  }

  // No money moves until real work is recorded. Neighbour field services run
  // on the neighbour's own site and produce a work order; posted offers must
  // name a completed, machine-bound harvest order and cannot reuse one.
  const service = FIELD_SERVICE_CONTRACTOR[offer.service];
  if (service === 'combine_harvest' && offer.siteStandStage !== 'mature') {
    return {
      state,
      code: 'NO_WORK_EVIDENCE',
      data: {
        offerId,
        fieldId: offer.fieldId,
        reason: 'the neighbour site has no standing crop left to harvest',
        enablingTool: 'quote_custom_job',
      },
    };
  }
  let workOrderId: string;
  let evidenceId = '';
  let fieldEffect: CustomJobFieldEffect = noFieldEffect(state);
  if (service !== undefined) {
    fieldEffect = customJobFieldEffect(
      state,
      offer,
      options.seed ?? 'farmbench',
      options.equipment,
    );
    if (fieldEffect.failureCode !== undefined) {
      return {
        state,
        code: fieldEffect.failureCode,
        data: fieldEffect.failureData ?? { offerId },
      };
    }
    if (fieldEffect.workOrderId === null) {
      return {
        state,
        code: 'CONTRACTOR_UNAVAILABLE',
        data: {
          offerId,
          reason:
            'no ready owned machine and contractor capacity exhausted for this service week',
          capacityPct: fieldEffect.capacityPct,
          enablingTool: 'hire_contractor',
        },
      };
    }
    workOrderId = fieldEffect.workOrderId;
    evidenceId = workOrderId;
  } else {
    const evidence = completedHarvestWorkEvidence(state, {
      ...(options.workOrderId === undefined
        ? {}
        : { workOrderId: options.workOrderId }),
    });
    if (!evidence.ok || evidence.orderId === undefined) {
      return {
        state,
        code: 'NO_WORK_EVIDENCE',
        data: {
          offerId,
          reason:
            'posted custom work requires a completed, machine-bound harvest work order',
          enablingTool: 'harvest_field',
        },
      };
    }
    evidenceId = `${evidence.orderId}:${evidence.machineId ?? ''}`;
    if (isCustomWorkSettled(state, evidenceId)) {
      return {
        state,
        code: 'ALREADY_SETTLED',
        data: { offerId, workOrderId: evidence.orderId, evidenceId },
      };
    }
    workOrderId = evidence.orderId;
  }
  // A capped contract must not be a silent loss: refuse a job whose booked
  // crew cost exceeds its published contract value before any state movement.
  const promisedCents = customWorkRevenueCents(offer.rateCents, offer.units);
  if (fieldEffect.crewCostCents > promisedCents) {
    return {
      state,
      code: 'LOSS_MAKING',
      data: {
        offerId,
        revenueCents: promisedCents,
        crewCostCents: fieldEffect.crewCostCents,
        reason: 'the crew cost exceeds the published contract value',
        enablingTool: 'buy_machine',
      },
    };
  }

  // One persisted ancillary ledger: phase and season headroom are cumulative
  // and shared with record_ancillary_income, so neither path can double the cap.
  const revenueCents = Math.min(
    grossCents,
    remainingPhaseCap,
    remainingSeasonCap,
  );
  // The phase/season cap can truncate the contract below its booked cost: the
  // job is refused rather than silently delivering a loss.
  if (
    fieldEffect.crewCostCents + fieldEffect.fuelCents + fieldEffect.wearCents >
    revenueCents
  ) {
    return {
      state,
      code: 'LOSS_MAKING',
      data: {
        offerId,
        revenueCents,
        crewCostCents: fieldEffect.crewCostCents,
        fuelCents: fieldEffect.fuelCents,
        wearCents: fieldEffect.wearCents,
        reason: 'the capped contract value is below the booked cost',
        enablingTool: 'buy_machine',
      },
    };
  }
  const seasonAfter = seasonIncomeCents + revenueCents;
  const claim =
    customWorkLateLiabilityCents({
      rateCents: offer.rateCents,
      units: offer.units,
      daysLate,
    }) + (completed ? 0 : Math.round(offer.rateCents * offer.units * 0.25));
  // The late/failure claim is never clipped to the recorded revenue: a capped
  // contract still owes the full claim, settled cash-first then payable.
  const liabilityCents = claim;
  const netCents = revenueCents - liabilityCents;
  const completedCleanly = completed && daysLate === 0;
  const hit = customWorkStandingHit(daysLate, completed);
  const jobState = customJobStanding(
    fieldEffect.state,
    offer,
    completedCleanly && revenueCents > 0,
    hit,
    evidenceId.length > 0 ? evidenceId : workOrderId,
  );
  const entries =
    revenueCents > 0
      ? [
          {
            accountId: 'cash',
            direction: 'debit' as const,
            amountCents: revenueCents,
          },
          {
            accountId: 'custom_work',
            direction: 'credit' as const,
            amountCents: revenueCents,
          },
        ]
      : [];
  const settled: SettledCustomJob = {
    offerId,
    clientId: offer.clientId,
    revenueCents,
    grossCents,
    liabilityCents,
    netCents,
    ownerHours,
    settledYearIndex: state.clock.yearIndex,
    settledDay: state.clock.day,
  };
  const withJobs = (next: FarmState): FarmState =>
    withCustomJobs(next, {
      acceptedOfferIds: [...jobs.acceptedOfferIds, offerId],
      settled: [...jobs.settled, settled],
      sites: next.extendedSystems?.customJobMarket?.sites ?? jobs.sites ?? [],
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
    settlement:
      revenueCents > 0
        ? grossCents > revenueCents
          ? 'capped'
          : 'settled'
        : 'blocked_by_cap',
    liabilityCents,
    netCents,
    phaseCapCents: phaseAncillaryCapCents(phase),
    remainingPhaseCapCents: Math.max(0, remainingPhaseCap - revenueCents),
    remainingSeasonCapCents: seasonAncillaryRemainingCents(seasonAfter),
    daysLate,
    dominanceTripped,
    dominanceBlocked,
    dominanceReason,
    evidenceId,
    ...(hit > 0 ? { standingHit: hit, enablingTool: 'quote_custom_job' } : {}),
    ...(fieldEffect.crewCostCents > 0
      ? { crewCostCents: fieldEffect.crewCostCents }
      : {}),
    ...(fieldEffect.fuelCents > 0 ? { fuelCents: fieldEffect.fuelCents } : {}),
    ...(fieldEffect.wearCents > 0 ? { wearCents: fieldEffect.wearCents } : {}),
    ...(fieldEffect.fuelBurnL > 0 ? { fuelBurnL: fieldEffect.fuelBurnL } : {}),
    basis: fieldEffect.basis,
    ...(fieldEffect.machineId === null
      ? {}
      : { machineId: fieldEffect.machineId }),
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
  // Late/failure liability goes through the canonical writer so an unfunded
  // claim lands on accounts payable rather than being clipped to revenue.
  if (liabilityCents > 0) {
    settledState = postCustomWorkLateLiability(
      settledState,
      settledState.clock,
      liabilityCents,
      completed ? 'Custom job late liability' : 'Custom job failure liability',
      `custom_job_liability:${offerId}`,
    );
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
  // Own machinery is the other cost basis: fuel and wear settle as their own
  // once-keyed leg so the operator's fleet participates in the revenue loop.
  const ownMachineCostCents = fieldEffect.fuelCents + fieldEffect.wearCents;
  if (ownMachineCostCents > 0) {
    const machineEntries = [
      ...(fieldEffect.fuelCents > 0
        ? [
            {
              accountId: 'fuel',
              direction: 'debit' as const,
              amountCents: fieldEffect.fuelCents,
            },
          ]
        : []),
      ...(fieldEffect.wearCents > 0
        ? [
            {
              accountId: 'repairs',
              direction: 'debit' as const,
              amountCents: fieldEffect.wearCents,
            },
          ]
        : []),
      {
        accountId: 'cash',
        direction: 'credit' as const,
        amountCents: ownMachineCostCents,
      },
    ];
    const machineLedger = postLedgerEntry(
      settledState.ledger,
      settledState.clock,
      `Custom job machine ${offerId}`,
      machineEntries,
      `custom_job_machine:${offerId}`,
    );
    settledState = {
      ...settledState,
      ledger: machineLedger,
      finance: {
        ...settledState.finance,
        cashCents: accountBalanceCents(machineLedger, 'cash'),
      },
    };
  }
  // Standing hit and dominance are published as notices so the outcome is
  // recoverable from the observation, not only the tool result.
  const noticeAppends: {
    readonly id: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: FarmState['clock']['phase'];
    readonly code: string;
    readonly message: string;
  }[] = [];
  if (hit > 0) {
    noticeAppends.push({
      id: `NOTICE-CUSTOM-STANDING-${offerId}-${state.clock.ticks}`,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      code: 'CUSTOM_WORK_STANDING_HIT',
      message: `custom work ${completed ? 'late' : 'failed'} for ${offer.clientId}: -${hit} standing`,
    });
  }
  if (dominanceTripped) {
    noticeAppends.push({
      id: `NOTICE-ANCILLARY-DOMINANCE-${state.clock.yearIndex}-${state.clock.day}`,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      code: 'ANCILLARY_DOMINANCE',
      message:
        'high-severity: ancillary income reached a dominance ceiling; further capped work earns nothing this phase or season',
    });
  }
  if (noticeAppends.length > 0) {
    const existingIds = new Set(
      settledState.notices.map((notice) => notice.id),
    );
    const fresh = noticeAppends.filter((notice) => !existingIds.has(notice.id));
    if (fresh.length > 0) {
      settledState = {
        ...settledState,
        notices: [...settledState.notices, ...fresh],
      };
    }
  }
  return {
    state: withOwnerHours(settledState, ownerHours),
    code: 'OK',
    data: resultData,
  };
}
