/**
 * Manure storage volume, hauling/export and on-farm composting.
 *
 * The seam is optional and NAV-neutral when absent. Generation uses the
 * existing calibrated per-head manure baselines; application drawdown reads
 * the existing compliance records, so no second nutrient ledger is created.
 */

import type { AnimalCatalog } from '../catalog/schemas.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli, uniform } from '../core/rng.ts';
import type { CalibratedSpeciesId } from './calibrated-livestock.ts';
import {
  loadedWageCentsPerHour,
  manureForDays,
  normalizeCalibratedSpeciesId,
} from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import {
  MMP_ANNUAL_UPDATE_GRACE_DAYS,
  MMP_LATE_PENALTY_CAP_CENTS,
  MMP_LATE_PENALTY_PCT,
  MMP_PENALTY_PREFIX,
  recordViolation,
} from './compliance.ts';
import {
  flowerBunchesToPounds,
  isFlowerLot,
  persistedFlowerSaleGrade,
} from './flower-contract.ts';
import { freightCostCents, TRUCK_PAYLOAD_LB } from './freight.ts';
import {
  PEN_MANURE_STORAGE_DAYS,
  penManureStorageCapacityKg,
} from './grazing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  calculateManureNutrients,
  isWithinProvisionalWinterManureBan,
  MANURE_PROFILES,
  type ManureVarianceRecordShape,
  manureProfileIdForSpecies,
  manureSetbackCheck,
  manureSnowCoverCm,
  manureVarianceActive,
  manureWinterSpreadAssessment,
} from './manure-application.ts';
import {
  MMP_ANNUAL_FEE_CAP_CENTS,
  MMP_ANNUAL_FEE_CENTS_PER_AU,
  MMP_ANNUAL_FEE_MIN_CENTS,
  manureApplicationAnimalUnitCapacity,
  mmpCadenceWindow,
  stateDerivedAnimalUnits,
} from './manure-management.ts';
import { applyNutrients, type NutrientApplication } from './soil.ts';
import { applySoilAmendment } from './soil-amendments.ts';
import type { ManureApplicationRecord } from './state/manure-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';
import { manureStorageSafe } from './waste-system.ts';
import { fieldWeatherProfileForField, weatherForField } from './weather.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Total herd manure seen at the last storage night, for delta billing. */
    readonly manureStorageLastHerdKg?: number;
    readonly manureOverflowMarks?: readonly string[];
  }
}

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
/**
 * A lot minted by a haul-sell. Purpose: the revenue was already credited by
 * the haul, so `sell_bulk_lot` must not pay for the same lot a second time.
 * Owner: manure storage; Sync: only `haulManure` sets `saleSettled`, and the
 * bulk-sale handler consumes the flag.
 */
export interface SettledManureLotState extends InventoryLotState {
  readonly saleSettled?: boolean;
}

/**
 * An application record whose mass was already drawn synchronously. Purpose:
 * the Night pass must not debit the same kilograms twice. Owner: manure
 * storage; Sync: the apply handler stamps `storageDrawn` and `appliedTodayKg`
 * skips flagged records.
 */
export type DrawnApplicationRecord = ManureApplicationRecord & {
  readonly storageDrawn?: boolean;
};

/**
 * One regulator-issued variance that lifts a calibrated winter spread ban.
 * Owned by `manure-application.ts`, which is also the single writer
 * (`issueManureVariance`) and reader (`manureVarianceActive`).
 */
export type ManureVarianceRecord = ManureVarianceRecordShape;

/** Published storage kinds with capacity and overflow bands. */
export const MANURE_STORAGE_KINDS = {
  pit: { label: 'Slurry pit', overflowFineCents: 12_000 },
  lagoon: { label: 'Lagoon', overflowFineCents: 18_000 },
  stockpile: { label: 'Manure stockpile', overflowFineCents: 8_000 },
} as const;

/**
 * Ongoing nightly duty per kilogram clamped while a facility is over capacity.
 * Purpose: the once-per-trigger fine is only an entry penalty, so sustained
 * overflow past a full pit still costs money every Night instead of allowing
 * unlimited free clamp loss. Owner: manure storage; Sync: charged in
 * `advanceManureStorageNight` whenever `clampLossKg > 0`.
 */
export const MANURE_OVERFLOW_DUTY_CENTS_PER_KG = 50;

/** One storage kind id. */
export type ManureStorageKind = keyof typeof MANURE_STORAGE_KINDS;

/** Destination whose mass counter is incremented by a storage draw. */
export type ManureStorageDrawKind = 'applied' | 'hauled' | 'windrowFeed';

/** Compost process bands. */
export const COMPOST_TURNS_REQUIRED = 3;
export const COMPOST_CURE_DAYS = 60;
export const COMPOST_FINISHED_SHARE = 0.55;
/** Minimum calendar days between turns; also the turn-due deadline window. */
export const COMPOST_TURN_INTERVAL_DAYS = 7;
/**
 * Bounded late-turn fine posted once per missed turn window (provisional).
 * Purpose: a stalled windrow costs something instead of sitting forever at
 * zero penalty; Owner: manure storage; Sync: charged by
 * `advanceManureStorageNight` when the turn deadline has passed.
 */
export const COMPOST_TURN_LATE_FINE_CENTS = 1_000;
/** Owner hours to turn one windrow (provisional). */
export const COMPOST_TURN_LABOUR_HOURS = 1.5;
// @lat: [[environmental-systems#Environmental systems#Waste handling]]
/** Owner hours to finish and cure one windrow (provisional). */
export const COMPOST_CURE_LABOUR_HOURS = 2;
export const COMPOST_LABOUR_CENTS_PER_HOUR = loadedWageCentsPerHour();
/**
 * Spreading charge per kilogram of finished compost (provisional). Purpose: a
 * windrow application is priced from the applied mass it actually spreads,
 * not a flat per-acre retail amendment fee that dwarfs a small windrow.
 * Owner: manure storage; Sync: passed to `applySoilAmendment` as an override.
 */
export const COMPOST_APPLICATION_CENTS_PER_KG = 5;
export const MAX_MANURE_FACILITIES = 12;
export const MAX_COMPOST_WINDROWS = 12;
export const MAX_MANURE_HAULS = 24;
/** Kilograms per truckload, derived from the existing payload constant. */
export const MANURE_KG_PER_LOAD = Math.round(TRUCK_PAYLOAD_LB * 0.45359237);
/** Kilograms per pound for flower-bunch feedstock mass conversion. */
const KILOGRAMS_PER_POUND = 0.45359237;

/** One bounded storage facility. */
export interface ManureFacilityRecord {
  readonly id: string;
  readonly kind: ManureStorageKind;
  readonly capacityKg: number;
  readonly levelKg: number;
  readonly conditionPct: number;
  /** Registration cost stamped at build time, used for NAV and repair pricing. */
  readonly registrationCostCents?: number;
  /**
   * Last dominant herd species that filled the store. Purpose: a windrow keeps
   * the producing species even after the herd pool drains to zero; Owner:
   * manure storage; Sync: written by `advanceManureStorageNight`.
   */
  readonly feedstockSpeciesId?: string;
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
  /** Feedstock herd species carried into nutrient and gate math at application. */
  readonly feedstockSpeciesId: string;
  /** Finished compost mass and documented shrink, reconciled at application. */
  readonly finishedKg: number;
  readonly lostKg: number;
  /** Owner hours booked for turning and finishing this windrow. */
  readonly labourHours?: number;
  /** Clock stamp on which the windrow reached cured status. */
  readonly curedOnYearIndex?: number | undefined;
  readonly curedOnDay?: number | undefined;
  /** Turn count whose missed turn window already paid the late-turn fine. */
  readonly lateTurnPenaltyTurnCount?: number | undefined;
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
  /** True when the haul paid cash at export and minted an already-settled lot. */
  readonly saleSettled: boolean;
}

export interface ManureMassLedgerState {
  readonly filledKg: number;
  readonly appliedKg: number;
  readonly hauledKg: number;
  readonly windrowFeedKg: number;
  readonly clampLossKg: number;
}

/** Optional farm-level manure storage state. */
export interface ManureStorageState {
  readonly facilities: readonly ManureFacilityRecord[];
  readonly windrows: readonly CompostWindrowRecord[];
  readonly hauls: readonly ManureHaulRecord[];
  readonly massLedger?: ManureMassLedgerState;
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
        readonly efficacyFactor?: number;
        readonly finishedKg?: number;
        readonly lostKg?: number;
        readonly labourHours?: number;
        readonly warnings?: readonly string[];
        readonly setbackBreach?: boolean;
        readonly disposedBunches?: number;
        readonly feedstockKg?: number;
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

function emptyMassLedger(): ManureMassLedgerState {
  return {
    filledKg: 0,
    appliedKg: 0,
    hauledKg: 0,
    windrowFeedKg: 0,
    clampLossKg: 0,
  };
}

function withMassDelta(
  storage: ManureStorageState,
  delta: Partial<ManureMassLedgerState>,
): ManureStorageState {
  const ledger = storage.massLedger ?? emptyMassLedger();
  return {
    ...storage,
    massLedger: {
      filledKg: ledger.filledKg + (delta.filledKg ?? 0),
      appliedKg: ledger.appliedKg + (delta.appliedKg ?? 0),
      hauledKg: ledger.hauledKg + (delta.hauledKg ?? 0),
      windrowFeedKg: ledger.windrowFeedKg + (delta.windrowFeedKg ?? 0),
      clampLossKg: ledger.clampLossKg + (delta.clampLossKg ?? 0),
    },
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
 * tick accrues, through the one shared species normalizer. Unknown species
 * still fall back safely to beef.
 * Owner: manure storage; Sync: keep the mapping aligned with
 * `normalizeCalibratedSpeciesId` in calibrated-livestock.
 */
function calibratedSpecies(speciesId: string): CalibratedSpeciesId {
  return normalizeCalibratedSpeciesId(speciesId) ?? 'beef_cow_calf';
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
  return Math.max(
    1,
    Math.round(capacityKg * MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY[kind]),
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
    return { ok: false, state, code: 'DUPLICATE_ID' };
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
        {
          id: facilityId,
          kind,
          capacityKg,
          levelKg: 0,
          conditionPct: 100,
          registrationCostCents: costCents,
        },
      ],
      windrows: current?.windrows ?? [],
      hauls: current?.hauls ?? [],
      massLedger: current?.massLedger ?? emptyMassLedger(),
    }),
    data: { id: facilityId, costCents },
  };
}

/**
 * Restores a manure facility toward full condition. Purpose: wear lowers
 * `conditionPct` and NAV with no remediation path; this prices the missing
 * condition from the stamped registration basis and posts a balanced repair
 * entry. Owner: manure storage; Sync: the single writer of facility
 * `conditionPct` above build time.
 */
export function repairManureFacility(
  state: FarmState,
  facilityId: string,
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
  const missingPct = Math.max(0, 100 - facility.conditionPct);
  if (missingPct <= 1e-9) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  const basis =
    facility.registrationCostCents ??
    manureFacilityRegistrationCostCents(facility.kind, facility.capacityKg);
  const costCents = Math.max(1, Math.round((basis * missingPct) / 100));
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const paid = pay(
    state,
    clock,
    costCents,
    `Manure facility repair: ${facilityId}`,
    'repairs',
  );
  const facilities = (manureStorageFor(paid) ?? current).facilities.map(
    (candidate) =>
      candidate.id === facilityId
        ? { ...candidate, conditionPct: 100 }
        : candidate,
  );
  return {
    ok: true,
    state: withStorage(paid, {
      ...(manureStorageFor(paid) ?? current),
      facilities,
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

/** Removes one amount from the canonical herd manure pool. */
export function removeManureFromPool(
  state: FarmState,
  manureKg: number,
  herdId?: string,
): { readonly state: FarmState; readonly removedKg: number } {
  if (!Number.isFinite(manureKg) || manureKg < 0) {
    throw new RangeError('manure draw must be finite and non-negative');
  }
  if (manureKg <= 0) return { state, removedKg: 0 };
  let remaining = manureKg;
  let removedKg = 0;
  const livestock = state.livestock.map((herd) => {
    if (herdId !== undefined && herd.id !== herdId) return herd;
    const available = Math.max(0, herd.manureKg ?? 0);
    const taken = Math.min(available, remaining);
    if (taken <= 0) return herd;
    remaining -= taken;
    removedKg += taken;
    return { ...herd, manureKg: available - taken };
  });
  if (removedKg <= 0) return { state, removedKg: 0 };
  const storage = manureStorageFor(state);
  const lastHerdKg = state.extendedSystems?.manureStorageLastHerdKg;
  const nextState: FarmState = {
    ...state,
    livestock,
    ...((storage?.facilities.length ?? 0) > 0 && lastHerdKg !== undefined
      ? {
          extendedSystems: {
            ...state.extendedSystems,
            manureStorageLastHerdKg: Math.max(0, lastHerdKg - removedKg),
          },
        }
      : {}),
  };
  return { state: nextState, removedKg };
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

/**
 * Draws existing stored mass in stable facility order, never recording more
 * outflow than the facilities actually contained.
 */
export function drawManureFromStorage(
  state: FarmState,
  manureKg: number,
  kind: ManureStorageDrawKind = 'applied',
  facilityId?: string,
): FarmState {
  if (!Number.isFinite(manureKg) || manureKg < 0) {
    throw new RangeError('manure draw must be finite and non-negative');
  }
  const current = manureStorageFor(state);
  if (current === undefined || current.facilities.length === 0) return state;
  const availableKg = current.facilities
    .filter(
      (facility) => facilityId === undefined || facility.id === facilityId,
    )
    .reduce((sum, facility) => sum + facility.levelKg, 0);
  const requestedKg = Math.min(manureKg, availableKg);
  if (requestedKg <= 0) return state;
  let remainingKg = requestedKg;
  const facilities = current.facilities.map((facility) => {
    if (facilityId !== undefined && facility.id !== facilityId) return facility;
    const takenKg = Math.min(facility.levelKg, remainingKg);
    remainingKg -= takenKg;
    return { ...facility, levelKg: facility.levelKg - takenKg };
  });
  const drawnKg = requestedKg - remainingKg;
  const delta =
    kind === 'applied'
      ? { appliedKg: drawnKg }
      : kind === 'hauled'
        ? { hauledKg: drawnKg }
        : { windrowFeedKg: drawnKg };
  return withStorage(state, withMassDelta({ ...current, facilities }, delta));
}

/**
 * Dominant feedstock species by herd manure mass, or undefined when no herd
 * has contributing mass. Purpose: keep the "last producer" fallback distinct
 * from an empty-pool beef default; Owner: manure storage.
 */
function dominantManureSpeciesWithMass(state: FarmState): string | undefined {
  let bestSpecies: string | undefined;
  let bestKg = 0;
  for (const herd of state.livestock) {
    const kg = Math.max(0, herd.manureKg ?? 0);
    if (kg > bestKg) {
      bestKg = kg;
      bestSpecies = herd.speciesId;
    }
  }
  return bestSpecies;
}

/**
 * Dominant feedstock species by herd manure mass. Purpose: a windrow carries
 * the nutrient profile of the herd that supplied it; Owner: manure storage;
 * Sync: when no herd has mass, prefer the first live herd over the beef
 * fallback so a layer or swine farm is not silently relabelled as beef.
 */
export function dominantManureSpecies(state: FarmState): string {
  return (
    dominantManureSpeciesWithMass(state) ??
    state.livestock.find((herd) => herd.head > 0)?.speciesId ??
    'beef_cow_calf'
  );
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
      .filter((record) => {
        const drawn = record as DrawnApplicationRecord;
        return (
          record.appliedAt.yearIndex === clock.yearIndex &&
          record.appliedAt.day === clock.day &&
          // The apply handler already drew synchronous records from the same
          // pool; re-debiting them here would charge the mass twice.
          drawn.storageDrawn !== true
        );
      })
      .reduce((sum, record) => sum + record.manureKg, 0),
  );
}

/** Published containment cost charged once per herd-day when the pen manure
 * pool overflows its storage window. */
export const HERD_MANURE_OVERFLOW_CONTAINMENT_CENTS = 5_000;

/**
 * Night pass for herds with no registered storage facility: a pen manure pool
 * that exceeds its published storage window raises the bounded
 * `MANURE_OVERFLOW` notice plus a `manure_overflow` violation and charges one
 * containment debit per herd-day. Returns the same state when nothing overflows.
 */
export function advanceHerdManurePoolOverflowNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  for (const herd of state.livestock) {
    if (herd.head <= 0) continue;
    const capacityKg = penManureStorageCapacityKg({
      speciesId: herd.speciesId,
      head: herd.head,
      housing: herd.housing === 'range' ? 'range' : 'confined',
    });
    if (!(capacityKg > 0)) continue;
    if ((herd.manureKg ?? 0) <= capacityKg) continue;
    const alreadyRecorded = (
      next.extendedSystems?.compliance?.violations ?? []
    ).some(
      (violation) =>
        violation.kind === 'manure_overflow' &&
        violation.herdId === herd.id &&
        violation.yearIndex === clock.yearIndex &&
        violation.day === clock.day,
    );
    if (alreadyRecorded) continue;
    next = recordViolation(next, {
      kind: 'manure_overflow',
      herdId: herd.id,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    next = pay(
      next,
      clock,
      HERD_MANURE_OVERFLOW_CONTAINMENT_CENTS,
      `Manure overflow containment: ${herd.id}`,
      'repairs',
    );
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-MANURE-OVERFLOW-${clock.yearIndex}-${clock.day}-${herd.id}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'MANURE_OVERFLOW',
          message: `${herd.id} pen manure pool exceeds its ${PEN_MANURE_STORAGE_DAYS}-day storage window`,
          enablingTool: 'manage_manure',
        },
      ],
    };
  }
  return next;
}

/** Night pass: fill from herd output, drawdown from applications, cure compost. */
export function advanceManureStorageNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const current = manureStorageFor(state);
  if (current === undefined || current.facilities.length === 0) {
    return advanceHerdManurePoolOverflowNight(state, clock);
  }
  // Fill from the delta of the one herd-authoritative pool rather than a
  // second per-head estimate, so field application and storage cannot diverge.
  const generation = manureReconciliation(state).fillKg;
  const drawdown = appliedTodayKg(state, clock);
  let next = drawManureFromStorage(state, drawdown, 'applied');
  const storageAfterDraw = manureStorageFor(next) ?? current;
  const marks = new Set(state.extendedSystems?.manureOverflowMarks ?? []);
  const capacityHeadroomKg = storageAfterDraw.facilities.reduce(
    (sum, facility) =>
      sum + Math.max(0, facility.capacityKg - facility.levelKg),
    0,
  );
  const acceptedKg = Math.min(generation, capacityHeadroomKg);
  const clampLossKg = Math.max(0, generation - acceptedKg);
  const fillSpecies = dominantManureSpeciesWithMass(state);
  const facilities = storageAfterDraw.facilities.map((facility) => {
    const headroomKg = Math.max(0, facility.capacityKg - facility.levelKg);
    const fillKg =
      capacityHeadroomKg > 0
        ? acceptedKg * (headroomKg / capacityHeadroomKg)
        : 0;
    const levelKg = Math.min(facility.capacityKg, facility.levelKg + fillKg);
    if (clampLossKg > 0 && levelKg >= facility.capacityKg - 1e-9) {
      if (!marks.has(facility.id)) {
        marks.add(facility.id);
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
              enablingTool: 'manage_manure',
            },
          ],
        };
      }
    } else if (
      levelKg <=
      facility.capacityKg * (1 - MANURE_PROVISIONAL_FREEBOARD_PCT)
    ) {
      marks.delete(facility.id);
    }
    return {
      ...facility,
      levelKg,
      ...(fillKg > 0 && fillSpecies !== undefined
        ? { feedstockSpeciesId: fillSpecies }
        : {}),
    };
  });
  if (clampLossKg > 0) {
    next = pay(
      next,
      clock,
      Math.round(clampLossKg * MANURE_OVERFLOW_DUTY_CENTS_PER_KG),
      `Manure storage overflow duty: ${clampLossKg} kg`,
      'fines',
    );
  }
  const windrows = storageAfterDraw.windrows.map((windrow) => {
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
    if (!cured) {
      // A missed turn deadline posts one bounded fine per missed window. The
      // marker keys off the windrow's current turnCount so turning resets the
      // window and a fresh deadline can be enforced.
      const lastTurnOrdinal =
        (windrow.lastTurnYearIndex ?? 0) * 365 + windrow.lastTurnDay;
      const turnDeadline = lastTurnOrdinal + COMPOST_TURN_INTERVAL_DAYS;
      const now = clock.yearIndex * 365 + clock.day;
      if (
        windrow.turnCount < COMPOST_TURNS_REQUIRED &&
        now > turnDeadline &&
        windrow.lateTurnPenaltyTurnCount !== windrow.turnCount
      ) {
        next = pay(
          next,
          clock,
          COMPOST_TURN_LATE_FINE_CENTS,
          `Compost turn overdue: ${windrow.id}`,
          'fines',
        );
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-MANURE-TURN-LATE-${clock.yearIndex}-${clock.day}-${windrow.id}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'MANURE_TURN_LATE',
              message: `Compost windrow ${windrow.id} missed its turn deadline (manage_manure action:turn)`,
              enablingTool: 'manage_manure',
            },
          ],
        };
        return {
          ...windrow,
          temperatureC,
          lateTurnPenaltyTurnCount: windrow.turnCount,
        };
      }
      return { ...windrow, temperatureC };
    }
    const labourHours =
      Math.round(
        ((windrow.labourHours ?? 0) + COMPOST_CURE_LABOUR_HOURS) * 100,
      ) / 100;
    if (windrow.curedOnYearIndex === undefined) {
      // Turn labour was already charged against owner hours at the tool; only
      // the cure/bookkeeping labour is a cash posting here, so the same hours
      // are never counted twice.
      const costCents = Math.round(
        COMPOST_CURE_LABOUR_HOURS * COMPOST_LABOUR_CENTS_PER_HOUR,
      );
      if (costCents > 0) {
        next = pay(
          next,
          clock,
          costCents,
          `Compost cure labour: ${windrow.id}`,
          'labor',
        );
      }
    }
    return {
      ...windrow,
      temperatureC,
      cured: true,
      curedOnYearIndex: clock.yearIndex,
      curedOnDay: clock.day,
      labourHours,
    };
  });
  const stored = withStorage(
    next,
    withMassDelta(
      {
        facilities,
        windrows,
        hauls: storageAfterDraw.hauls,
        ...(storageAfterDraw.massLedger === undefined
          ? {}
          : { massLedger: storageAfterDraw.massLedger }),
      },
      { filledKg: generation, clampLossKg },
    ),
  );
  const afterOverflow = removeManureFromPool(stored, clampLossKg);
  return {
    ...afterOverflow.state,
    extendedSystems: {
      ...afterOverflow.state.extendedSystems,
      manureStorageLastHerdKg: herdManureKg(afterOverflow.state),
      // Episode marks must always name a live facility, even after a disposal
      // path that did not clear them.
      manureOverflowMarks: [...marks].filter((id) =>
        facilities.some((facility) => facility.id === id),
      ),
    },
  };
}

/** Projects days until a facility is full at the current generation rate. */
export function daysToFull(state: FarmState, facilityId: string): number {
  const facilities = manureStorageFor(state)?.facilities ?? [];
  const facility = facilities.find((item) => item.id === facilityId);
  if (facility === undefined) return 0;
  const headroomKg = Math.max(0, facility.capacityKg - facility.levelKg);
  if (headroomKg <= 0) return 0;
  const totalHeadroomKg = facilities.reduce(
    (sum, item) => sum + Math.max(0, item.capacityKg - item.levelKg),
    0,
  );
  const pooled = manureReconciliation(state).fillKg;
  const totalDaily = pooled > 0 ? pooled : dailyManureKg(state);
  // The Night fill is headroom-proportional, so the projection must use this
  // facility's share of the daily fill rather than an equal split.
  const daily =
    totalHeadroomKg > 0 ? totalDaily * (headroomKg / totalHeadroomKg) : 0;
  if (daily <= 0) return 365;
  return Math.max(0, Math.round(headroomKg / daily));
}

/** Published provisional manure price when no catalog product is registered. */
export const MANURE_PROVISIONAL_CENTS_PER_KG = 1.2;

/**
 * Haul records filed in one crop year. Purpose: the published 24-haul cap is a
 * seasonal operating limit, so retained records from an earlier year must not
 * consume next season's allowance. Owner: manure storage; Sync: read the same
 * `yearIndex` stamp the Night sweep and the haul record write use.
 */
export function haulsForYear(
  state: FarmState,
  yearIndex: number,
): readonly ManureHaulRecord[] {
  return (manureStorageFor(state)?.hauls ?? []).filter(
    (haul) => haul.yearIndex === yearIndex,
  );
}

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
  if (!Number.isSafeInteger(kg) || kg < 1) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  // The facility level is the stored-mass authority: after the producing herd
  // is sold the herd pool can be empty while the store still holds manure.
  if (kg > facility.levelKg) {
    return { ok: false, state, code: 'INSUFFICIENT_INVENTORY' };
  }
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (sell && (!Number.isFinite(priceCentsPerKg) || priceCentsPerKg < 0)) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const currentYearHauls = haulsForYear(state, clock.yearIndex);
  if (currentYearHauls.length >= MAX_MANURE_HAULS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const loads = Math.max(1, Math.ceil(kg / MANURE_KG_PER_LOAD));
  const costCents = freightCostCents(distanceKm, loads);
  const revenueCents = sell ? Math.round(kg * priceCentsPerKg) : 0;
  if (state.finance.cashCents + revenueCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const record: ManureHaulRecord = {
    id: `HAUL-${clock.yearIndex}-${clock.day}-${currentYearHauls.length}`,
    facilityId,
    kg,
    distanceKm,
    loads,
    costCents,
    revenueCents,
    yearIndex: clock.yearIndex,
    day: clock.day,
    saleSettled: sell,
  };
  // Keep the herd pool in sync for the kilograms it still holds; stored mass
  // beyond the pool is drawn from the facility alone.
  const poolDraw = removeManureFromPool(
    state,
    Math.min(kg, herdManureKg(state)),
  );
  const storageDraw = drawManureFromStorage(
    poolDraw.state,
    kg,
    'hauled',
    facilityId,
  );
  const paid = pay(
    storageDraw,
    clock,
    costCents,
    `Manure haul: ${facilityId}`,
    'storage',
    revenueCents,
  );
  const lotId = sell
    ? uniqueNoticeId(
        `L-MANURE-${clock.yearIndex}-${clock.day}-${currentYearHauls.length}`,
        paid.inventory,
      )
    : undefined;
  const paidStorage = manureStorageFor(paid) ?? current;
  return {
    ok: true,
    state: {
      ...withStorage(paid, {
        ...paidStorage,
        hauls: [...paidStorage.hauls, record],
      }),
      ...(lotId === undefined
        ? {}
        : {
            inventory: [
              ...paid.inventory,
              {
                id: lotId,
                productId: 'manure',
                quantity: kg,
                unit: 'kg',
                valueCents: 0,
                saleSettled: true,
              } as SettledManureLotState,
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

/**
 * Feedstock options for one compost windrow. A `lotId` diverts cull flower
 * bunches straight into the windrow (mass derived from the flower bunch
 * contract) instead of drawing stored herd manure.
 */
export interface CompostPileOptions {
  readonly lotId?: string;
  readonly bunches?: number;
}

/** Starts a compost windrow from stored manure or a cull flower lot. */
export function buildCompostPile(
  state: FarmState,
  facilityId: string,
  feedstockKg: number,
  clock: SimClock,
  options?: CompostPileOptions,
): ManureResult {
  const current = manureStorageFor(state);
  const index = current?.facilities.findIndex(
    (facility) => facility.id === facilityId,
  );
  const facility = current?.facilities[index ?? -1];
  if (current === undefined || facility === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (current.windrows.length >= MAX_COMPOST_WINDROWS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const activeWindrowSequence = current.windrows.reduce((highest, windrow) => {
    const suffix = Number(windrow.id.slice(windrow.id.lastIndexOf('-') + 1));
    return Number.isSafeInteger(suffix)
      ? Math.max(highest, suffix + 1)
      : highest;
  }, 0);
  const windrowSequence = Math.max(
    Math.floor(current.massLedger?.windrowFeedKg ?? 0),
    activeWindrowSequence,
  );
  // A cull flower lot is a feedstock source in its own right: the bunch count
  // converts through the published bunch net weight, the lot is debited, and
  // the windrow records the flower feedstock species instead of herd manure.
  if (options?.lotId !== undefined) {
    const lot = state.inventory.find((item) => item.id === options.lotId);
    if (lot === undefined) return { ok: false, state, code: 'NOT_FOUND' };
    if (!isFlowerLot(lot) || lot.unit !== 'bunch') {
      return { ok: false, state, code: 'VALIDATION_ERROR' };
    }
    if (persistedFlowerSaleGrade(lot) !== 'cull') {
      return { ok: false, state, code: 'UNACCEPTED_GRADE' };
    }
    const requested =
      options.bunches !== undefined && Number.isFinite(options.bunches)
        ? options.bunches
        : lot.quantity;
    const bunches = Math.max(1, Math.min(lot.quantity, Math.floor(requested)));
    const pileKg = Math.max(
      1,
      Math.floor(
        flowerBunchesToPounds(lot.productId, bunches) * KILOGRAMS_PER_POUND,
      ),
    );
    const flowerWindrow: CompostWindrowRecord = {
      id: `COMPOST-${clock.yearIndex}-${clock.day}-${windrowSequence}`,
      facilityId,
      builtYearIndex: clock.yearIndex,
      builtDay: clock.day,
      feedstockKg: pileKg,
      turnCount: 0,
      temperatureC: 38,
      cured: false,
      lastTurnDay: clock.day,
      lastTurnYearIndex: clock.yearIndex,
      feedstockSpeciesId: 'flower_cull',
      finishedKg: Math.floor(pileKg * COMPOST_FINISHED_SHARE),
      lostKg: pileKg - Math.floor(pileKg * COMPOST_FINISHED_SHARE),
      labourHours: 0,
    };
    const withFlowerWindrow = withStorage(state, {
      ...withMassDelta(current, {
        filledKg: pileKg,
        windrowFeedKg: pileKg,
      }),
      windrows: [...current.windrows, flowerWindrow],
    });
    return {
      ok: true,
      state: {
        ...withFlowerWindrow,
        inventory: consumeInventoryQuantity(
          withFlowerWindrow.inventory,
          lot.id,
          bunches,
        ),
      },
      data: {
        id: flowerWindrow.id,
        costCents: 0,
        lotId: lot.id,
        disposedBunches: bunches,
        feedstockKg: pileKg,
      },
    };
  }
  if (!Number.isSafeInteger(feedstockKg) || feedstockKg < 1) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  // Stored mass is authoritative; the herd pool only has to cover what it
  // still holds, so a sold-out herd cannot strand a full facility.
  if (feedstockKg > facility.levelKg) {
    return { ok: false, state, code: 'INSUFFICIENT_INVENTORY' };
  }
  // The facility remembers the last species that filled it, so a pool drained
  // by an earlier haul or application cannot relabel the windrow as beef.
  const feedstockSpeciesId =
    facility.feedstockSpeciesId ?? dominantManureSpecies(state);
  // Refuse an unresolvable feedstock species at build time instead of
  // stranding a windrow that can never be applied (and would hold a
  // MAX_COMPOST_WINDROWS slot forever).
  if (manureProfileIdForSpecies(feedstockSpeciesId) === null) {
    return { ok: false, state, code: 'UNSUPPORTED_SPECIES' };
  }
  const poolDraw = removeManureFromPool(
    state,
    Math.min(feedstockKg, herdManureKg(state)),
  );
  const storageDraw = drawManureFromStorage(
    poolDraw.state,
    feedstockKg,
    'windrowFeed',
    facilityId,
  );
  const storageAfterDraw = manureStorageFor(storageDraw) ?? current;
  const windrow: CompostWindrowRecord = {
    id: `COMPOST-${clock.yearIndex}-${clock.day}-${windrowSequence}`,
    facilityId,
    builtYearIndex: clock.yearIndex,
    builtDay: clock.day,
    feedstockKg,
    turnCount: 0,
    temperatureC: 38,
    cured: false,
    lastTurnDay: clock.day,
    lastTurnYearIndex: clock.yearIndex,
    feedstockSpeciesId,
    finishedKg: Math.floor(feedstockKg * COMPOST_FINISHED_SHARE),
    lostKg: feedstockKg - Math.floor(feedstockKg * COMPOST_FINISHED_SHARE),
    labourHours: 0,
  };
  return {
    ok: true,
    state: withStorage(storageDraw, {
      ...storageAfterDraw,
      windrows: [...storageAfterDraw.windrows, windrow],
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
  // Three turns are the whole cure requirement: a fourth turn would only
  // inflate the (already charged) turn labour record without changing state.
  if (windrow.turnCount >= COMPOST_TURNS_REQUIRED) {
    return { ok: false, state, code: 'PREREQUISITE' };
  }
  const lastTurnOrdinal =
    (windrow.lastTurnYearIndex ?? 0) * 365 + windrow.lastTurnDay;
  if (
    clock.yearIndex * 365 + clock.day - lastTurnOrdinal <
    COMPOST_TURN_INTERVAL_DAYS
  ) {
    return { ok: false, state, code: 'PREREQUISITE' };
  }
  const windrows = [...current.windrows];
  windrows[index as number] = {
    ...windrow,
    turnCount: windrow.turnCount + 1,
    lastTurnDay: clock.day,
    lastTurnYearIndex: clock.yearIndex,
    labourHours:
      Math.round(
        ((windrow.labourHours ?? 0) + COMPOST_TURN_LABOUR_HOURS) * 100,
      ) / 100,
  };
  return {
    ok: true,
    state: withStorage(state, {
      facilities: current.facilities,
      windrows,
      hauls: current.hauls,
      ...(current.massLedger === undefined
        ? {}
        : { massLedger: current.massLedger }),
    }),
    data: {
      id: windrow.id,
      costCents: 0,
      labourHours: COMPOST_TURN_LABOUR_HOURS,
    },
  };
}

/**
 * Retires a windrow without applying it. Purpose: no windrow may be
 * permanently stranded — a declared discard path frees its
 * `MAX_COMPOST_WINDROWS` slot and lets the facility be disposed. Owner:
 * manure storage; Sync: mass was already debited from the store when the
 * windrow was built (`windrowFeedKg`), so discarding only filters the
 * windrow out and never changes the mass ledger.
 */
export function discardCompostWindrow(
  state: FarmState,
  windrowId: string,
): ManureResult {
  const current = manureStorageFor(state);
  const windrow = current?.windrows.find((item) => item.id === windrowId);
  if (current === undefined || windrow === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  return {
    ok: true,
    state: withStorage(state, {
      facilities: current.facilities,
      windrows: current.windrows.filter((item) => item.id !== windrowId),
      hauls: current.hauls,
      ...(current.massLedger === undefined
        ? {}
        : { massLedger: current.massLedger }),
    }),
    data: { id: windrowId, costCents: 0 },
  };
}

/** Applies finished compost through the existing soil-amendment path. */
export function applyFinishedCompost(
  state: FarmState,
  windrowId: string,
  fieldId: string,
  clock: SimClock,
  seed: string = state.runConfig?.weatherSeed ?? 'farmbench',
  catalog?: AnimalCatalog,
): ManureResult {
  const current = manureStorageFor(state);
  const windrow = current?.windrows.find((item) => item.id === windrowId);
  if (current === undefined || windrow === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  if (!windrow.cured) return { ok: false, state, code: 'NOT_READY' };
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const profileId = manureProfileIdForSpecies(windrow.feedstockSpeciesId);
  if (profileId === null) {
    // No nutrient profile for this feedstock species: reject before charging
    // the amendment or consuming the windrow, so mass and cash are preserved.
    return { ok: false, state, code: 'UNSUPPORTED' };
  }
  const applied = applySoilAmendment(state, fieldId, 'compost', clock, {
    costCentsOverride: Math.max(
      1,
      Math.round(windrow.finishedKg * COMPOST_APPLICATION_CENTS_PER_KG),
    ),
    // Record the applied mass so the amendment history is mass-aware.
    appliedKg: Math.max(1, windrow.finishedKg),
    // The windrow's nitrogen mass is applied directly below; the catalog's
    // flat per-acre compost N credit would double-count it.
    nitrogenCreditKgHa: 0,
  });
  if (!applied.ok) return { ok: false, state, code: applied.code };
  // A same-field/same-day repeat is an idempotent acknowledgement with no new
  // charge or record. Refuse it instead of consuming the windrow while the
  // raw nutrients are still applied for free.
  if (applied.data.idempotent === true) {
    return { ok: false, state, code: 'PRECONDITION_FAILED' };
  }
  // Compost is manure: the same state-derived setback and winter gates that
  // govern `apply_manure` govern it here, and the feedstock species carries
  // its own nutrient profile instead of a hardcoded beef-cow label.
  let flagged = applied.state;
  let efficacyFactor = 1;
  const warnings: string[] = [];
  const setback = manureSetbackCheck({
    ...(field.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: field.distanceToWaterM }),
    ...(field.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: field.distanceToWellM }),
    ...(field.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: field.distanceToHouseM }),
    ...((
      field as unknown as {
        readonly waterClass?:
          | 'ordinary'
          | 'high_quality'
          | 'outstanding_iowa_water';
      }
    ).waterClass === undefined
      ? {}
      : {
          waterClass: (
            field as unknown as {
              readonly waterClass:
                | 'ordinary'
                | 'high_quality'
                | 'outstanding_iowa_water';
            }
          ).waterClass,
        }),
    ...(field.incorporatedWithin24hSameDate === undefined
      ? {}
      : {
          incorporatedWithin24hSameDate: field.incorporatedWithin24hSameDate,
        }),
    ...(field.permanentVegetatedBufferFt === undefined
      ? {}
      : { permanentVegetatedBufferFt: field.permanentVegetatedBufferFt }),
  });
  // Unknown distances are not treated as compliant: `apply_manure` halves
  // efficacy and records a runoff violation, so compost does the same. One
  // `manure_runoff` record per application, matching `apply_manure`.
  const runoffReasons: string[] = [];
  const setbackDistancesUnknown =
    field.distanceToWaterM === undefined ||
    field.distanceToWellM === undefined ||
    field.distanceToHouseM === undefined;
  if (setbackDistancesUnknown) {
    warnings.push('setback_unknown:state_distances_required');
    efficacyFactor *= 0.5;
    runoffReasons.push('setback_unknown');
  }
  if (setback.breach) {
    warnings.push(...setback.warnings);
    efficacyFactor *= setback.efficacyFactor;
    runoffReasons.push(...setback.warnings);
  }
  if (runoffReasons.length > 0) {
    flagged = recordViolation(flagged, {
      kind: 'manure_runoff',
      fieldId,
      reason: runoffReasons.join('+'),
    });
  }
  const varianceActive = manureVarianceActive(state, clock.yearIndex);
  // Field-local weather drives the snow/frozen inputs; the regional series
  // alone ignores a frost pocket that decides whether compost is prohibited.
  const winterWeather = weatherForField({
    seed,
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: clock.yearIndex,
    day: clock.day,
    fieldId: field.id,
    profile: fieldWeatherProfileForField(field),
  });
  const winterAssessment = manureWinterSpreadAssessment({
    cropYearDay: clock.day,
    nutrientBasis: MANURE_PROFILES[profileId].nutrientBasis,
    animalUnitCapacity: manureApplicationAnimalUnitCapacity(state, catalog),
    snowCoverCm: manureSnowCoverCm(winterWeather),
    groundFrozen: winterWeather.tMinC <= 0 || field.soil.temperatureC <= 0,
    ...(varianceActive ? { emergencyDnrVariance: true } : {}),
  });
  const winterProhibited = winterAssessment.applicable
    ? winterAssessment.prohibited
    : isWithinProvisionalWinterManureBan(clock.day);
  if (winterProhibited && !varianceActive) {
    warnings.push(
      winterAssessment.applicable
        ? `winter_rule:${winterAssessment.reasons.join('+')}`
        : 'winter_ban_window:Dec21-Apr1',
    );
    efficacyFactor *= 0.5;
    flagged = recordViolation(flagged, { kind: 'manure_window', fieldId });
  }
  const nutrients = calculateManureNutrients({
    speciesId: windrow.feedstockSpeciesId,
    manureKg: Math.max(1, windrow.finishedKg),
    acres: field.acres,
    fieldAcres: field.acres,
    applicationMethod: 'immediate_incorporation',
  });
  const soil = nutrients?.soilApplication;
  const scaledSoil =
    soil === undefined
      ? null
      : {
          ...(soil.nitrogenKgHa === undefined
            ? {}
            : { nitrogenKgHa: soil.nitrogenKgHa * efficacyFactor }),
          ...(soil.phosphorusKgHa === undefined
            ? {}
            : { phosphorusKgHa: soil.phosphorusKgHa * efficacyFactor }),
          ...(soil.potassiumKgHa === undefined
            ? {}
            : { potassiumKgHa: soil.potassiumKgHa * efficacyFactor }),
        };
  const fields =
    scaledSoil === null
      ? flagged.fields
      : flagged.fields.map((candidate) =>
          candidate.id === fieldId
            ? {
                ...candidate,
                soil: applyNutrients(candidate.soil, scaledSoil),
              }
            : candidate,
        );
  return {
    ok: true,
    state: withStorage(
      { ...flagged, fields },
      {
        facilities: current.facilities,
        windrows: current.windrows.filter((item) => item.id !== windrowId),
        hauls: current.hauls,
        ...(current.massLedger === undefined
          ? {}
          : { massLedger: current.massLedger }),
      },
    ),
    data: {
      id: windrowId,
      costCents: applied.data.costCents,
      ...(scaledSoil === null ? {} : { nutrients: scaledSoil }),
      efficacyFactor,
      finishedKg: windrow.finishedKg,
      lostKg: windrow.lostKg,
      warnings,
      setbackBreach: setback.breach || setbackDistancesUnknown,
    },
  };
}

/**
 * Provisional freeboard kept below a full store (estimate/low). Purpose: gives
 * the shared safety helper a published bound so a near-full facility can be
 * flagged before it tops over; Owner: manure storage; Sync: used only by the
 * alert/surface layer, never by the calibrated overflow fine math.
 */
export const MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1;

/** Condition below which a storage facility is surfaced for a repair pass. */
export const MANURE_FACILITY_LOW_CONDITION_PCT = 60;

/**
 * Fill-level, compost-readiness, turn-due and MMP-cadence alerts. Purpose: the
 * status/observation surface reads one engine view so reconciliation, safety
 * and cadence helpers stay live instead of documented-only. Owner: manure
 * storage; Sync: alert ids are stable `manure:*` codes for notice mapping.
 */
export function manureAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly deadlineDay?: number;
  readonly data?: Record<string, unknown>;
}[] {
  const current = manureStorageFor(state);
  const facilities = current?.facilities ?? [];
  const windrows = current?.windrows ?? [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
    deadlineDay?: number;
    data?: Record<string, unknown>;
  }[] = [];
  for (const facility of facilities) {
    const fill =
      facility.capacityKg > 0 ? facility.levelKg / facility.capacityKg : 0;
    if (fill >= 0.8 || daysToFull(state, facility.id) <= 7) {
      alerts.push({
        id: `manure:full:${facility.id}`,
        kind: 'event',
        message: `Manure storage ${facility.id} is near capacity`,
        severity: fill >= 0.95 ? 'high' : 'medium',
        enablingTool: 'manage_manure',
      });
    }
    // Freeboard is an independent safety condition: a near-capacity facility
    // must still be told its freeboard is short, not only that it is filling.
    if (
      !manureStorageSafe(
        facility.capacityKg,
        facility.levelKg,
        facility.capacityKg * MANURE_PROVISIONAL_FREEBOARD_PCT,
      )
    ) {
      alerts.push({
        id: `manure:unsafe_freeboard:${facility.id}`,
        kind: 'event',
        message: `Manure storage ${facility.id} has insufficient freeboard`,
        severity: 'medium',
        enablingTool: 'manage_manure',
      });
    }
    // Wear lowers condition and NAV; surface a worn store with the repair
    // action so the decay has a recovery path the agent can discover.
    if (facility.conditionPct <= MANURE_FACILITY_LOW_CONDITION_PCT) {
      alerts.push({
        id: `manure:condition:${facility.id}`,
        kind: 'event',
        message: `Manure storage ${facility.id} is at ${facility.conditionPct}% condition (manage_manure action:repair)`,
        severity: facility.conditionPct <= 30 ? 'medium' : 'low',
        enablingTool: 'manage_manure',
        data: { facilityId: facility.id, conditionPct: facility.conditionPct },
      });
    }
  }
  const reconciliation = manureReconciliation(state);
  if (reconciliation.fillKg > 0 && reconciliation.storageKg > 0) {
    alerts.push({
      id: 'manure:reconciliation',
      kind: 'event',
      message: `Herd ${reconciliation.herdKg}kg / storage ${reconciliation.storageKg}kg / fill ${reconciliation.fillKg}kg`,
      severity: 'low',
      enablingTool: 'manage_manure',
    });
  }
  const cadence = mmpCadenceView(state, state.clock);
  if (
    cadence.annualUpdateOverdue ||
    cadence.overduePenaltyCents > 0 ||
    cadence.penalizedUnpaidYears.length > 0
  ) {
    const outstandingYears = [
      ...new Set([...cadence.overdueYears, ...cadence.penalizedUnpaidYears]),
    ];
    alerts.push({
      id: 'manure:mmp_overdue',
      kind: 'event',
      message: `MMP annual update overdue for ${outstandingYears.join(',')} (${cadence.overduePenaltyCents}c${
        cadence.penalizedUnpaidYears.length > 0
          ? '; penalized, still unpaid'
          : ''
      })`,
      severity: 'high',
      enablingTool: 'file_report',
    });
  }
  const now = state.clock.yearIndex * 365 + state.clock.day;
  for (const windrow of windrows) {
    if (windrow.cured) {
      alerts.push({
        id: `manure:cured:${windrow.id}`,
        kind: 'event',
        message: `Compost windrow ${windrow.id} is ready`,
        severity: 'low',
        enablingTool: 'manage_manure',
      });
    } else if (
      windrow.turnCount < COMPOST_TURNS_REQUIRED &&
      now - ((windrow.lastTurnYearIndex ?? 0) * 365 + windrow.lastTurnDay) >=
        COMPOST_TURN_INTERVAL_DAYS
    ) {
      const deadlineOrdinal =
        (windrow.lastTurnYearIndex ?? 0) * 365 +
        windrow.lastTurnDay +
        COMPOST_TURN_INTERVAL_DAYS;
      const deadlineYearIndex = Math.floor((deadlineOrdinal - 1) / 365);
      const deadlineDay = deadlineOrdinal - deadlineYearIndex * 365;
      alerts.push({
        id: `manure:turn_due:${windrow.id}`,
        kind: 'event',
        message: `Compost windrow ${windrow.id} needs turning by year ${deadlineYearIndex} day ${deadlineDay} (manage_manure action:turn)`,
        severity: 'low',
        enablingTool: 'manage_manure',
        deadlineDay,
        data: {
          windrowId: windrow.id,
          deadlineYearIndex,
          deadlineDay,
        },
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
  /** Due years already penalized whose annual update is still unpaid. */
  readonly penalizedUnpaidYears: readonly number[];
}

/**
 * Computes MMP annual-update due flags and overdue penalties from stored
 * last-update years rather than a constant "unconfigured" status. Paid years
 * are excluded; penalized-but-unpaid years stay visible in
 * `penalizedUnpaidYears` while `overdueYears` keeps each penalty postable once.
 */
export function mmpCadenceView(
  state: FarmState,
  clock: SimClock = state.clock,
): MmpCadenceView {
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const window = mmpCadenceWindow(plan, clock, MMP_ANNUAL_UPDATE_GRACE_DAYS);
  if (window.anniversaryDayOfCropYear === undefined) {
    return {
      planFiled: window.planFiled,
      annualUpdateDue: false,
      annualUpdateOverdue: false,
      unpaidDueYears: [],
      overdueYears: [],
      overduePenaltyCents: 0,
      penalizedUnpaidYears: [],
    };
  }
  const anniversary = window.anniversaryDayOfCropYear;
  const applications = state.programsState?.applications ?? [];
  const filings = plan?.filings ?? [];
  // A seeded plan may carry an initial filing date with no `filings` row yet;
  // fall back to the state-derived capacity so its overdue penalty is not
  // silently zeroed.
  const capacity =
    filings[filings.length - 1]?.animalUnitCapacity ??
    stateDerivedAnimalUnits(state);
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
  const penalizedUnpaid: number[] = [];
  let penalty = 0;
  for (const dueYear of window.dueYears) {
    if (
      plan?.lastAnnualFeePaidYearIndex !== undefined &&
      dueYear <= plan.lastAnnualFeePaidYearIndex
    ) {
      continue;
    }
    if (applications.includes(`${MMP_PENALTY_PREFIX}${dueYear}`)) {
      // The penalty is posted, but the annual update is still unpaid: keep it
      // visible to the alert surface while excluding it from the once-only
      // penalty set the Night sweep relies on.
      unpaid.push(dueYear);
      penalizedUnpaid.push(dueYear);
      continue;
    }
    unpaid.push(dueYear);
    if (window.overdueYears.includes(dueYear)) {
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
    penalizedUnpaidYears: penalizedUnpaid,
  };
}

/** Total live MMP overdue penalty cents for the current crop-year clock. */
export function mmpOverduePenaltyCents(
  state: FarmState,
  clock: SimClock = state.clock,
): number {
  return mmpCadenceView(state, clock).overduePenaltyCents;
}
