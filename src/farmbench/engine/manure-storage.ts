/**
 * Manure storage volume, hauling/export and on-farm composting.
 *
 * The seam is optional and NAV-neutral when absent. Generation uses the
 * existing calibrated per-head manure baselines; application drawdown reads
 * the existing compliance records, so no second nutrient ledger is created.
 */
// @lat: [[environmental-systems#Manure storage and valorization]]
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli, uniform } from '../core/rng.ts';
import type { CalibratedSpeciesId } from './calibrated-livestock.ts';
import { manureForDays } from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import {
  MMP_ANNUAL_UPDATE_GRACE_DAYS,
  MMP_LATE_PENALTY_CAP_CENTS,
  MMP_LATE_PENALTY_PCT,
  MMP_PENALTY_PREFIX,
} from './compliance.ts';
import { freightCostCents, TRUCK_PAYLOAD_LB } from './elevator.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { calculateManureNutrients } from './manure-application.ts';
import {
  MMP_ANNUAL_FEE_CAP_CENTS,
  MMP_ANNUAL_FEE_CENTS_PER_AU,
  MMP_ANNUAL_FEE_MIN_CENTS,
} from './manure-management.ts';
import { applyNutrients, type NutrientApplication } from './soil.ts';
import { applySoilAmendment } from './soil-amendments.ts';
import type { FarmState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Total herd manure seen at the last storage night, for delta billing. */
    readonly manureStorageLastHerdKg?: number;
  }
}

/** Published storage kinds with capacity and overflow bands. */
export const MANURE_STORAGE_KINDS = {
  pit: { label: 'Slurry pit', overflowFineCents: 12_000 },
  lagoon: { label: 'Lagoon', overflowFineCents: 18_000 },
  stockpile: { label: 'Solid stockpile', overflowFineCents: 8_000 },
} as const;

/** One storage kind id. */
export type ManureStorageKind = keyof typeof MANURE_STORAGE_KINDS;

/** Compost process bands. */
export const COMPOST_TURNS_REQUIRED = 3;
export const COMPOST_CURE_DAYS = 60;
export const COMPOST_FINISHED_SHARE = 0.55;
export const MAX_MANURE_FACILITIES = 12;
export const MAX_COMPOST_WINDROWS = 12;
export const MAX_MANURE_HAULS = 24;
/** Kilograms per truckload, derived from the existing payload constant. */
export const MANURE_KG_PER_LOAD = Math.round(TRUCK_PAYLOAD_LB * 0.45359237);

/** One bounded storage facility. */
export interface ManureFacilityRecord {
  readonly id: string;
  readonly kind: ManureStorageKind;
  readonly capacityKg: number;
  readonly levelKg: number;
  readonly conditionPct: number;
}

/** One bounded compost windrow. */
export interface CompostWindrowRecord {
  readonly id: string;
  readonly facilityId: string;
  readonly builtYearIndex: number;
  readonly builtDay: number;
  readonly feedstockKg: number;
  readonly turnCount: number;
  readonly temperatureC: number;
  readonly cured: boolean;
  readonly lastTurnDay: number;
  readonly lastTurnYearIndex?: number | undefined;
}

/** One bounded export/haul record. */
export interface ManureHaulRecord {
  readonly id: string;
  readonly facilityId: string;
  readonly kg: number;
  readonly distanceKm: number;
  readonly loads: number;
  readonly costCents: number;
  readonly revenueCents: number;
  readonly yearIndex: number;
  readonly day: number;
}

/** Optional farm-level manure storage state. */
export interface ManureStorageState {
  readonly facilities: readonly ManureFacilityRecord[];
  readonly windrows: readonly CompostWindrowRecord[];
  readonly hauls: readonly ManureHaulRecord[];
}

/** Augmentation: manure storage is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly manureStorage?: ManureStorageState;
  }
}

/** Result of a manure action. */
export type ManureResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        readonly lotId?: string;
        readonly nutrients?: NutrientApplication;
        readonly freightCents?: number;
        readonly revenueCents?: number;
        readonly netProceedsCents?: number;
      };
    }
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

/** Returns the manure storage seam, or undefined. */
export function manureStorageFor(
  state: FarmState,
): ManureStorageState | undefined {
  return state.extendedSystems?.manureStorage;
}

/** Replaces the seam while preserving all other extended seams. */
function withStorage(state: FarmState, storage: ManureStorageState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, manureStorage: storage },
  };
}

/** Posts a balanced posting between two accounts and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: string,
  revenueCents = 0,
): FarmState {
  if (costCents <= 0 && revenueCents <= 0) return state;
  const revenueAccount =
    accountId === 'other_income' ? 'livestock_sales' : 'other_income';
  const net = costCents - revenueCents;
  const postings = [
    ...(costCents > 0
      ? [{ accountId, direction: 'debit' as const, amountCents: costCents }]
      : []),
    ...(revenueCents > 0
      ? [
          {
            accountId: revenueAccount,
            direction: 'credit' as const,
            amountCents: revenueCents,
          },
        ]
      : []),
    ...(net > 0
      ? [{ accountId: 'cash', direction: 'credit' as const, amountCents: net }]
      : net < 0
        ? [
            {
              accountId: 'cash',
              direction: 'debit' as const,
              amountCents: -net,
            },
          ]
        : []),
  ];
  const ledger = postLedgerEntry(state.ledger, clock, memo, postings);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Maps a herd species id to the calibrated manure baseline id.
 * Purpose: the storage/day readouts must use the same per-head rate the daily
 * tick accrues. A guardian dog has its own catalog-backed baseline instead of
 * the beef-cow fallback; unknown species still fall back safely to beef.
 * Owner: manure storage; Sync: keep the dog rate aligned with the catalog.
 */
function calibratedSpecies(speciesId: string): CalibratedSpeciesId {
  if (speciesId === 'layer' || speciesId === 'broiler') return speciesId;
  if (speciesId === 'sheep') return 'sheep';
  if (speciesId === 'swine') return 'swine_finish';
  if (speciesId === 'guardian_dog' || speciesId === 'dog') {
    return 'guardian_dog';
  }
  return 'beef_cow_calf';
}

/** Provisional registration cents per kilogram of design capacity, by kind. */
export const MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY: Readonly<
  Record<ManureStorageKind, number>
> = {
  pit: 1.2,
  lagoon: 0.8,
  stockpile: 0.4,
};

/** Prices a storage facility by kind and design capacity in whole cents. */
export function manureFacilityRegistrationCostCents(
  kind: ManureStorageKind,
  capacityKg: number,
): number {
  if (!Object.hasOwn(MANURE_STORAGE_KINDS, kind)) {
    throw new RangeError('unknown manure storage kind');
  }
  if (!Number.isFinite(capacityKg) || capacityKg < 1) {
    throw new RangeError('facility capacity must be finite and positive');
  }
  return Math.round(
    capacityKg * MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY[kind],
  );
}

/** Registers a priced storage facility into the opt-in domain. */
export function registerManureFacility(
  state: FarmState,
  facilityId: string,
  kind: ManureStorageKind,
  capacityKg: number,
): ManureResult {
  const current = manureStorageFor(state);
  if (!Object.hasOwn(MANURE_STORAGE_KINDS, kind)) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (
    !Number.isFinite(capacityKg) ||
    capacityKg < 1 ||
    facilityId.length === 0
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const facilities = current?.facilities ?? [];
  if (facilities.some((facility) => facility.id === facilityId)) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  if (facilities.length >= MAX_MANURE_FACILITIES) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = manureFacilityRegistrationCostCents(kind, capacityKg);
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const paid = pay(
    state,
    state.clock,
    costCents,
    `Manure facility registration: ${facilityId}`,
    'storage',
  );
  return {
    ok: true,
    state: withStorage(paid, {
      facilities: [
        ...facilities,
        { id: facilityId, kind, capacityKg, levelKg: 0, conditionPct: 100 },
      ],
      windrows: current?.windrows ?? [],
      hauls: current?.hauls ?? [],
    }),
    data: { id: facilityId, costCents },
  };
}

/** Live herd manure pool: the single authority shared by field and storage flows. */
export function herdManureKg(state: FarmState): number {
  return Math.round(
    state.livestock.reduce(
      (sum, herd) => sum + Math.max(0, herd.manureKg ?? 0),
      0,
    ),
  );
}

/**
 * Reconciliation view between the herd pool and the storage pool. `fillKg`
 * is the delta the last storage night credited; a negative delta is clamped
 * to zero so a field application can never mint storage volume.
 */
export function manureReconciliation(state: FarmState): {
  readonly herdKg: number;
  readonly storageKg: number;
  readonly lastHerdKg: number;
  readonly fillKg: number;
} {
  const herdKg = herdManureKg(state);
  const lastHerdKg = state.extendedSystems?.manureStorageLastHerdKg ?? 0;
  return {
    herdKg,
    storageKg: Math.round(
      (manureStorageFor(state)?.facilities ?? []).reduce(
        (sum, facility) => sum + facility.levelKg,
        0,
      ),
    ),
    lastHerdKg,
    fillKg: Math.max(0, herdKg - lastHerdKg),
  };
}

/** Draws an applied amount from the same storage pool the sell path reads. */
export function drawManureFromStorage(
  state: FarmState,
  manureKg: number,
): FarmState {
  const current = manureStorageFor(state);
  if (current === undefined || current.facilities.length === 0) return state;
  const share = manureKg / current.facilities.length;
  return withStorage(state, {
    ...current,
    facilities: current.facilities.map((facility) => ({
      ...facility,
      levelKg: Math.max(0, facility.levelKg - share),
    })),
  });
}

/** Total manure generated by all herds in one day. */
export function dailyManureKg(state: FarmState): number {
  return Math.round(
    state.livestock.reduce(
      (sum, herd) =>
        sum + manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1),
      0,
    ),
  );
}

/** Total manure applied today through the existing compliance records. */
function appliedTodayKg(state: FarmState, clock: SimClock): number {
  const records =
    state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
  return Math.round(
    records
      .filter(
        (record) =>
          record.appliedAt.yearIndex === clock.yearIndex &&
          record.appliedAt.day === clock.day,
      )
      .reduce((sum, record) => sum + record.manureKg, 0),
  );
}

/** Night pass: fill from herd output, drawdown from applications, cure compost. */
export function advanceManureStorageNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const current = manureStorageFor(state);
  if (current === undefined || current.facilities.length === 0) return state;
  // Fill from the delta of the one herd-authoritative pool rather than a
  // second per-head estimate, so field application and storage cannot diverge.
  const herdKg = herdManureKg(state);
  const generation =
    Math.max(
      0,
      herdKg - (state.extendedSystems?.manureStorageLastHerdKg ?? 0),
    ) / current.facilities.length;
  const drawdown = appliedTodayKg(state, clock) / current.facilities.length;
  let next = state;
  const facilities = current.facilities.map((facility) => {
    const before = facility.levelKg;
    const after = Math.max(0, before + generation - drawdown);
    const overflow = after > facility.capacityKg;
    if (overflow) {
      next = pay(
        next,
        clock,
        MANURE_STORAGE_KINDS[facility.kind].overflowFineCents,
        `Manure storage overflow: ${facility.id}`,
        'fines',
      );
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-MANURE-OVERFLOW-${clock.yearIndex}-${clock.day}-${facility.id}`,
              next.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'MANURE_OVERFLOW',
            message: `${facility.id} is over capacity`,
          },
        ],
      };
    }
    return { ...facility, levelKg: Math.min(facility.capacityKg, after) };
  });
  const windrows = current.windrows.map((windrow) => {
    if (windrow.cured) return windrow;
    const roll = bernoulli(
      0.4,
      seed,
      'manure.compost',
      clock.day,
      `heat:${windrow.id}`,
      0,
    );
    const noise = uniform(
      seed,
      'manure.compost',
      clock.day,
      `temp:${windrow.id}`,
      0,
    );
    const temperatureC = roll
      ? Math.round(52 + noise * 12)
      : Math.round(38 + noise * 10);
    const age =
      clock.yearIndex * 365 +
      clock.day -
      (windrow.builtYearIndex * 365 + windrow.builtDay);
    const cured =
      windrow.turnCount >= COMPOST_TURNS_REQUIRED && age >= COMPOST_CURE_DAYS;
    return { ...windrow, temperatureC, cured };
  });
  const stored = withStorage(next, {
    facilities,
    windrows,
    hauls: current.hauls,
  });
  return {
    ...stored,
    extendedSystems: {
      ...stored.extendedSystems,
      manureStorageLastHerdKg: herdKg,
    },
  };
}

/** Projects days until a facility is full at the current generation rate. */
export function daysToFull(state: FarmState, facilityId: string): number {
  const facility = manureStorageFor(state)?.facilities.find(
    (item) => item.id === facilityId,
  );
  if (facility === undefined) return 0;
  const daily =
    dailyManureKg(state) /
    Math.max(1, manureStorageFor(state)?.facilities.length ?? 1);
  if (daily <= 0) return 365;
  return Math.max(
    0,
    Math.round((facility.capacityKg - facility.levelKg) / daily),
  );
}

/** Published provisional manure price when no catalog product is registered. */
export const MANURE_PROVISIONAL_CENTS_PER_KG = 1.2;

/**
 * Hauls or exports manure, priced with the existing freight helper. The sale
 * price comes from one shared catalog/provisional accessor in the tool layer;
 * freight is always charged separately and net proceeds are published.
 */
export function haulManure(
  state: FarmState,
  facilityId: string,
  kg: number,
  distanceKm: number,
  clock: SimClock,
  sell: boolean,
  priceCentsPerKg = MANURE_PROVISIONAL_CENTS_PER_KG,
): ManureResult {
  const current = manureStorageFor(state);
  const index = current?.facilities.findIndex(
    (facility) => facility.id === facilityId,
  );
  const facility = current?.facilities[index ?? -1];
  if (current === undefined || facility === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (!Number.isFinite(kg) || kg < 1 || kg > facility.levelKg) {
    return { ok: false, state, code: 'INSUFFICIENT_INVENTORY' };
  }
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (current.hauls.length >= MAX_MANURE_HAULS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const loads = Math.max(1, Math.ceil(kg / MANURE_KG_PER_LOAD));
  const costCents = freightCostCents(distanceKm, loads);
  const revenueCents = sell ? Math.round(kg * priceCentsPerKg) : 0;
  if (state.finance.cashCents + revenueCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const record: ManureHaulRecord = {
    id: `HAUL-${clock.yearIndex}-${clock.day}-${current.hauls.length}`,
    facilityId,
    kg: Math.floor(kg),
    distanceKm,
    loads,
    costCents,
    revenueCents,
    yearIndex: clock.yearIndex,
    day: clock.day,
  };
  const facilities = [...current.facilities];
  facilities[index as number] = {
    ...facility,
    levelKg: Math.max(0, facility.levelKg - Math.floor(kg)),
  };
  const paid = pay(
    state,
    clock,
    costCents,
    `Manure haul: ${facilityId}`,
    'storage',
    revenueCents,
  );
  const lotId = sell
    ? uniqueNoticeId(
        `L-MANURE-${clock.yearIndex}-${clock.day}-${current.hauls.length}`,
        paid.inventory,
      )
    : undefined;
  return {
    ok: true,
    state: {
      ...withStorage(paid, {
        facilities,
        windrows: current.windrows,
        hauls: [...current.hauls, record],
      }),
      ...(lotId === undefined
        ? {}
        : {
            inventory: [
              ...paid.inventory,
              {
                id: lotId,
                productId: 'manure',
                quantity: Math.floor(kg),
                unit: 'kg',
                valueCents: revenueCents,
              },
            ],
          }),
    },
    data: {
      id: record.id,
      costCents: costCents - revenueCents,
      freightCents: costCents,
      revenueCents,
      netProceedsCents: revenueCents - costCents,
      ...(lotId === undefined ? {} : { lotId }),
    },
  };
}

/** Starts a compost windrow from stored feedstock. */
export function buildCompostPile(
  state: FarmState,
  facilityId: string,
  feedstockKg: number,
  clock: SimClock,
): ManureResult {
  const current = manureStorageFor(state);
  const index = current?.facilities.findIndex(
    (facility) => facility.id === facilityId,
  );
  const facility = current?.facilities[index ?? -1];
  if (current === undefined || facility === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (
    !Number.isFinite(feedstockKg) ||
    feedstockKg < 1 ||
    feedstockKg > facility.levelKg
  ) {
    return { ok: false, state, code: 'INSUFFICIENT_INVENTORY' };
  }
  if (current.windrows.length >= MAX_COMPOST_WINDROWS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const windrow: CompostWindrowRecord = {
    id: `COMPOST-${clock.yearIndex}-${clock.day}-${current.windrows.length}`,
    facilityId,
    builtYearIndex: clock.yearIndex,
    builtDay: clock.day,
    feedstockKg: Math.floor(feedstockKg),
    turnCount: 0,
    temperatureC: 38,
    cured: false,
    lastTurnDay: clock.day,
  };
  const facilities = [...current.facilities];
  facilities[index as number] = {
    ...facility,
    levelKg: Math.max(0, facility.levelKg - Math.floor(feedstockKg)),
  };
  return {
    ok: true,
    state: withStorage(state, {
      facilities,
      windrows: [...current.windrows, windrow],
      hauls: current.hauls,
    }),
    data: { id: windrow.id, costCents: 0 },
  };
}

/** Turns a windrow; a minimum interval prevents instantly curing it. */
export function turnCompost(
  state: FarmState,
  windrowId: string,
  clock: SimClock,
): ManureResult {
  const current = manureStorageFor(state);
  const index = current?.windrows.findIndex(
    (windrow) => windrow.id === windrowId,
  );
  const windrow = current?.windrows[index ?? -1];
  if (current === undefined || windrow === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (windrow.cured) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const lastTurnOrdinal =
    (windrow.lastTurnYearIndex ?? 0) * 365 + windrow.lastTurnDay;
  if (clock.yearIndex * 365 + clock.day - lastTurnOrdinal < 7) {
    return { ok: false, state, code: 'PREREQUISITE' };
  }
  const windrows = [...current.windrows];
  windrows[index as number] = {
    ...windrow,
    turnCount: windrow.turnCount + 1,
    lastTurnDay: clock.day,
    lastTurnYearIndex: clock.yearIndex,
  };
  return {
    ok: true,
    state: withStorage(state, {
      facilities: current.facilities,
      windrows,
      hauls: current.hauls,
    }),
    data: { id: windrow.id, costCents: 0 },
  };
}

/** Applies finished compost through the existing soil-amendment path. */
export function applyFinishedCompost(
  state: FarmState,
  windrowId: string,
  fieldId: string,
  clock: SimClock,
): ManureResult {
  const current = manureStorageFor(state);
  const windrow = current?.windrows.find((item) => item.id === windrowId);
  if (current === undefined || windrow === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (!windrow.cured) return { ok: false, state, code: 'NOT_READY' };
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const applied = applySoilAmendment(state, fieldId, 'compost', clock);
  if (!applied.ok) return { ok: false, state, code: applied.code };
  const nutrients = calculateManureNutrients({
    speciesId: 'beef_cow_calf',
    manureKg: Math.max(1, windrow.feedstockKg * COMPOST_FINISHED_SHARE),
    acres: field.acres,
    fieldAcres: field.acres,
    applicationMethod: 'immediate_incorporation',
  });
  const fields =
    nutrients === null
      ? applied.state.fields
      : applied.state.fields.map((candidate) =>
          candidate.id === fieldId
            ? {
                ...candidate,
                soil: applyNutrients(candidate.soil, nutrients.soilApplication),
              }
            : candidate,
        );
  return {
    ok: true,
    state: withStorage(
      { ...applied.state, fields },
      {
        facilities: current.facilities,
        windrows: current.windrows.filter((item) => item.id !== windrowId),
        hauls: current.hauls,
      },
    ),
    data: {
      id: windrowId,
      costCents: applied.data.costCents,
      ...(nutrients === null ? {} : { nutrients: nutrients.soilApplication }),
    },
  };
}

/** Fill-level and compost-readiness alerts. */
export function manureAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const current = manureStorageFor(state);
  if (current === undefined) return [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
  for (const facility of current.facilities) {
    const fill =
      facility.capacityKg > 0 ? facility.levelKg / facility.capacityKg : 0;
    if (fill >= 0.8 || daysToFull(state, facility.id) <= 7) {
      alerts.push({
        id: `manure:full:${facility.id}`,
        kind: 'event',
        message: `Manure storage ${facility.id} is near capacity`,
        severity: fill >= 0.95 ? 'high' : 'medium',
      });
    }
  }
  for (const windrow of current.windrows) {
    if (windrow.cured) {
      alerts.push({
        id: `manure:cured:${windrow.id}`,
        kind: 'event',
        message: `Compost windrow ${windrow.id} is ready`,
        severity: 'low',
      });
    }
  }
  return alerts;
}

/** Live MMP cadence and penalty readout derived from stored plan state. */
export interface MmpCadenceView {
  readonly planFiled: boolean;
  readonly anniversaryDayOfCropYear?: number;
  readonly annualUpdateDue: boolean;
  readonly annualUpdateOverdue: boolean;
  readonly unpaidDueYears: readonly number[];
  readonly overdueYears: readonly number[];
  readonly overduePenaltyCents: number;
}

/**
 * Computes MMP annual-update due flags and overdue penalties from stored
 * last-update years rather than a constant "unconfigured" status. Years
 * already paid or already penalized are excluded so a night sweep can post
 * each penalty once.
 */
export function mmpCadenceView(
  state: FarmState,
  clock: SimClock = state.clock,
): MmpCadenceView {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const filedAt = plan?.initialFiledAt;
  const anniversary = plan?.anniversaryDayOfCropYear;
  if (
    plan === undefined ||
    filedAt === undefined ||
    anniversary === undefined
  ) {
    return {
      planFiled: filedAt !== undefined,
      annualUpdateDue: false,
      annualUpdateOverdue: false,
      unpaidDueYears: [],
      overdueYears: [],
      overduePenaltyCents: 0,
    };
  }
  const applications = state.programsState?.applications ?? [];
  const filings = plan.filings ?? [];
  const capacity = filings[filings.length - 1]?.animalUnitCapacity ?? 0;
  const fee =
    capacity > 0
      ? Math.min(
          MMP_ANNUAL_FEE_CAP_CENTS,
          Math.max(
            MMP_ANNUAL_FEE_MIN_CENTS,
            Math.round(capacity * MMP_ANNUAL_FEE_CENTS_PER_AU),
          ),
        )
      : 0;
  const perYearPenalty = Math.min(
    MMP_LATE_PENALTY_CAP_CENTS,
    Math.round(fee * MMP_LATE_PENALTY_PCT),
  );
  const unpaid: number[] = [];
  const overdue: number[] = [];
  let penalty = 0;
  for (
    let dueYear = filedAt.yearIndex + 1;
    dueYear <= clock.yearIndex;
    dueYear += 1
  ) {
    const reached = dueYear < clock.yearIndex || clock.day >= anniversary;
    if (!reached) continue;
    if (
      plan.lastAnnualFeePaidYearIndex !== undefined &&
      dueYear <= plan.lastAnnualFeePaidYearIndex
    ) {
      continue;
    }
    if (applications.includes(`${MMP_PENALTY_PREFIX}${dueYear}`)) continue;
    unpaid.push(dueYear);
    const graceReached =
      dueYear < clock.yearIndex ||
      clock.day >= anniversary + MMP_ANNUAL_UPDATE_GRACE_DAYS;
    if (graceReached) {
      overdue.push(dueYear);
      penalty += perYearPenalty;
    }
  }
  return {
    planFiled: true,
    anniversaryDayOfCropYear: anniversary,
    annualUpdateDue: unpaid.length > 0,
    annualUpdateOverdue: overdue.length > 0,
    unpaidDueYears: unpaid,
    overdueYears: overdue,
    overduePenaltyCents: penalty,
  };
}

/** Total live MMP overdue penalty cents for the current crop-year clock. */
export function mmpOverduePenaltyCents(
  state: FarmState,
  clock: SimClock = state.clock,
): number {
  return mmpCadenceView(state, clock).overduePenaltyCents;
}
