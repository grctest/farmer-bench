/**
 * Harvest logistics: grain-cart assignment, custom crews and straw/stover
 * fate. Records are advisory/bounded; they do not replace the scheduler.
 */
import { compareCodeUnits } from '../core/canonical.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { isFlowerCropId } from './flower-contract.ts';
import { workerAvailable } from './labor.ts';
import { FIELD_WORK_MIN_SKILL } from './labour-ramp.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  type HandHarvestLabourRequirement,
  handHarvestLabourRequirementForCrop,
} from './scheduler/capacity.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crop-operations#Crop operations#Harvest logistics]]
/** Published cart and crew capacities. */
export const CART_CAPACITY_BU = 250;
export const COMBINE_THROUGHPUT_BU_H = 900;
export const CUSTOM_CREW_COST_CENTS_PER_DAY = 45_000;
export const MAX_CUSTOM_CREWS = 8;
export const MAX_CART_ASSIGNMENTS = 12;
/** Ceiling for the settled yield loss a fully starved combine can incur. */
export const MAX_STARVATION_LOSS_PCT = 20;
/** Residue removed from the field when the straw is grazed, not chopped. */
export const STRAW_GRAZE_REMOVAL_FRACTION = 0.5;

/** One cart assignment with a starvation risk estimate. */
export interface CartAssignment {
  readonly id: string;
  readonly orderId: string;
  readonly cartId: string;
  readonly cartCapacityBu: number;
  readonly starvationRisk: number;
  /** Harvested lot linked to this cart assignment when one already exists. */
  readonly lotId?: string;
}

/** One dated custom-crew booking. */
export interface CustomCrewBooking {
  readonly id: string;
  readonly crewId: string;
  readonly startDay: number;
  readonly days: number;
  readonly costCents: number;
  /** Crop year the window falls in; a booking never covers a later year. */
  readonly yearIndex?: number;
  /** Crop-aware hand-picking terms when this booking supplies harvest labour. */
  readonly cropId?: string;
  readonly crewSize?: number;
  readonly hoursPerAcre?: number;
  readonly costCentsPerAcre?: number;
  /** Acres this booking was priced for; coverage requires it to cover the field. */
  readonly bookedAcres?: number;
}

/** Optional harvest-logistics seam. */
export interface HarvestLogisticsState {
  readonly carts: readonly CartAssignment[];
  readonly crews: readonly CustomCrewBooking[];
}

/** Augmentation: harvest logistics are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly harvestLogistics?: HarvestLogisticsState;
  }
}

/** Result of a harvest-logistics action. */
export type HarvestResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

/** Returns the seam, or an empty shape for reads. */
export function logisticsFor(state: FarmState): HarvestLogisticsState {
  return state.extendedSystems?.harvestLogistics ?? { carts: [], crews: [] };
}

/** True when a paid custom-crew booking (not the payroll crew) covers the cut. */
export function customCrewCovers(
  state: FarmState,
  cropId: string,
  day: number,
  requiredCrew: number,
  requiredAcres: number,
  yearIndex: number = state.clock.yearIndex,
): boolean {
  return logisticsFor(state).crews.some(
    (crew) =>
      crew.cropId === cropId &&
      (crew.yearIndex ?? state.clock.yearIndex) === yearIndex &&
      (crew.crewSize ?? 0) >= requiredCrew &&
      (crew.bookedAcres ?? 0) >= requiredAcres &&
      day >= crew.startDay &&
      day < crew.startDay + crew.days,
  );
}

/**
 * True when either a booked custom contractor crew or the farm's own employed
 * crew covers today's hand harvest. Purpose: the peak payroll cutting crew
 * must be able to gate a cut without paying a second contractor crew. Owner:
 * engine/harvest-logistics.ts. Sync: both `handHarvestCrewCovers` (harvest
 * gate) and the observation crew alert read this one predicate.
 */
export function handHarvestCrewCovered(
  state: FarmState,
  cropId: string,
  day: number,
  requiredCrew: number,
  requiredAcres: number,
  yearIndex: number = state.clock.yearIndex,
  operatorId?: string | null,
): boolean {
  if (
    customCrewCovers(state, cropId, day, requiredCrew, requiredAcres, yearIndex)
  ) {
    return true;
  }
  // The owner cutting by hand is the minimum-input fallback: no custom crew
  // or 4-person payroll crew is prerequisite when the owner is the operator.
  if (operatorId === 'W-owner') return true;
  if (handHarvestLabourRequirementForCrop(cropId) === null) return false;
  const requiredSpecialty = isFlowerCropId(cropId)
    ? 'flower_cutter'
    : 'machine_operator';
  const minSkill = isFlowerCropId(cropId) ? 0.6 : FIELD_WORK_MIN_SKILL;
  const seams = new Map(
    (state.workerSeams ?? []).map((seam) => [seam.workerId, seam] as const),
  );
  const qualified = (state.labour?.workers ?? []).filter(
    (worker) =>
      worker.employed &&
      workerAvailable(worker, 0) &&
      worker.skill >= minSkill &&
      seams.get(worker.id)?.specialty === requiredSpecialty,
  );
  return qualified.length >= requiredCrew;
}

function withLogistics(
  state: FarmState,
  value: HarvestLogisticsState,
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, harvestLogistics: value },
  };
}

/** Derived grain-cart capacity from the farm's own grain tanks, or the published default. */
export function derivedCartCapacityBu(state: FarmState): number {
  const tanks = state.machinery.machines
    .map((machine) => machine.grainTankCapacityBu ?? 0)
    .filter((capacity) => Number.isFinite(capacity) && capacity >= 1);
  return tanks.length > 0 ? Math.max(...tanks) : CART_CAPACITY_BU;
}

/** Starvation risk for a harvest order, derived from the carts assigned to it. */
export function harvestStarvationRisk(
  state: FarmState,
  orderId: string,
): number {
  const carts = logisticsFor(state).carts.filter(
    (cart) => cart.orderId === orderId,
  );
  if (carts.length === 0) return 0;
  const capacity = carts.reduce(
    (total, cart) => total + cart.cartCapacityBu,
    0,
  );
  return (
    Math.round(
      Math.max(0, Math.min(1, 1 - capacity / COMBINE_THROUGHPUT_BU_H)) * 1000,
    ) / 1000
  );
}

/** Share of the harvested lot lost to combine starvation (percent, 0..MAX). */
export function harvestStarvationLossPct(
  state: FarmState,
  orderId: string,
): number {
  return Math.round(
    harvestStarvationRisk(state, orderId) * MAX_STARVATION_LOSS_PCT,
  );
}

/** Assigns a grain cart to a live harvest order; small carts starve the combine. */
export function assignGrainCart(
  state: FarmState,
  orderId: string,
  cartId: string,
): HarvestResult {
  if (orderId.length === 0 || cartId.length === 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const order = state.workOrders.find((item) => item.id === orderId);
  if (order === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (
    order.operation !== 'harvest' ||
    ['complete', 'cancelled', 'failed'].includes(order.status)
  ) {
    return { ok: false, state, code: 'PRECONDITION_FAILED' };
  }
  const current = logisticsFor(state);
  if (
    current.carts.some(
      (cart) => cart.orderId === orderId && cart.cartId === cartId,
    )
  ) {
    return { ok: false, state, code: 'DUPLICATE_RECORD' };
  }
  if (current.carts.length >= MAX_CART_ASSIGNMENTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const cartCapacityBu = derivedCartCapacityBu(state);
  const assignedCapacity =
    current.carts
      .filter((cart) => cart.orderId === orderId)
      .reduce((total, cart) => total + cart.cartCapacityBu, 0) + cartCapacityBu;
  const starvationRisk = Math.max(
    0,
    Math.min(1, 1 - assignedCapacity / COMBINE_THROUGHPUT_BU_H),
  );
  const lotId = `L-${orderId}`;
  const cartLot = state.inventory.find(
    (lot) =>
      lot.id === lotId &&
      lot.storageStructureId === undefined &&
      (lot.unit === 'bu' ||
        lot.storageQuality?.handlingClass === 'grain' ||
        lot.storageQuality?.handlingClass === 'oilseed'),
  );
  const record: CartAssignment = {
    id: uniqueNoticeId(`CART-${orderId}`, current.carts),
    orderId,
    cartId,
    cartCapacityBu,
    starvationRisk: Math.round(starvationRisk * 1000) / 1000,
    ...(cartLot === undefined ? {} : { lotId: cartLot.id }),
  };
  const nextState =
    cartLot === undefined
      ? withLogistics(state, {
          ...current,
          carts: [...current.carts, record],
        })
      : {
          ...withLogistics(state, {
            ...current,
            carts: [...current.carts, record],
          }),
          inventory: state.inventory.map((lot) =>
            lot.id === cartLot.id
              ? {
                  ...lot,
                  stagedExposure: {
                    sinceYearIndex:
                      lot.stagedExposure?.sinceYearIndex ??
                      state.clock.yearIndex,
                    sinceDay: lot.stagedExposure?.sinceDay ?? state.clock.day,
                    nightsPriced: lot.stagedExposure?.nightsPriced ?? 0,
                    covered: lot.stagedExposure?.covered ?? false,
                    verminControlled:
                      lot.stagedExposure?.verminControlled ?? false,
                    ...(lot.stagedExposure?.coveredYearIndex === undefined
                      ? {}
                      : {
                          coveredYearIndex: lot.stagedExposure.coveredYearIndex,
                        }),
                    ...(lot.stagedExposure?.coveredDay === undefined
                      ? {}
                      : { coveredDay: lot.stagedExposure.coveredDay }),
                    ...(lot.stagedExposure?.verminControlledYearIndex ===
                    undefined
                      ? {}
                      : {
                          verminControlledYearIndex:
                            lot.stagedExposure.verminControlledYearIndex,
                        }),
                    ...(lot.stagedExposure?.verminControlledDay === undefined
                      ? {}
                      : {
                          verminControlledDay:
                            lot.stagedExposure.verminControlledDay,
                        }),
                    inCart: true,
                  },
                }
              : lot,
          ),
        };
  return {
    ok: true,
    state: nextState,
    data: { id: record.id, costCents: 0 },
  };
}

/** Books a custom harvest crew for a priced window. */
export function bookCustomCrew(
  state: FarmState,
  crewId: string,
  startDay: number,
  days: number,
  clock: SimClock,
  requirement?: HandHarvestLabourRequirement | null,
  acres = 1,
): HarvestResult {
  const current = logisticsFor(state);
  const bookingDays = days;
  if (
    !Number.isSafeInteger(startDay) ||
    startDay < clock.day ||
    startDay > 365 ||
    !Number.isSafeInteger(bookingDays) ||
    bookingDays < 1 ||
    startDay + bookingDays - 1 > 365
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (current.crews.length >= MAX_CUSTOM_CREWS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const bookingOrdinal = clock.yearIndex * 365 + startDay;
  if (
    current.crews.some((crew) => {
      const crewOrdinal =
        (crew.yearIndex ?? clock.yearIndex) * 365 + crew.startDay;
      return (
        bookingOrdinal < crewOrdinal + crew.days &&
        crewOrdinal < bookingOrdinal + bookingDays
      );
    })
  ) {
    return { ok: false, state, code: 'SLOT_FULL' };
  }
  const bookedAcres = Number.isFinite(acres) && acres > 0 ? acres : 1;
  const labourCostCents =
    requirement === undefined || requirement === null
      ? 0
      : Math.round(requirement.costCentsPerAcre * bookedAcres);
  const costCents = Math.max(
    CUSTOM_CREW_COST_CENTS_PER_DAY * bookingDays,
    labourCostCents,
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Custom harvest crew: ${crewId}`,
    [
      {
        accountId: 'contractor_expense',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const record: CustomCrewBooking = {
    id: uniqueNoticeId(`CREW-${clock.yearIndex}-${crewId}`, current.crews),
    crewId,
    startDay,
    days: bookingDays,
    costCents,
    yearIndex: clock.yearIndex,
    bookedAcres,
    ...(requirement === undefined || requirement === null
      ? {}
      : {
          cropId: requirement.cropId,
          crewSize: requirement.crewSize,
          hoursPerAcre: requirement.hoursPerAcre,
          costCentsPerAcre: requirement.costCentsPerAcre,
        }),
  };
  return {
    ok: true,
    state: {
      ...withLogistics(state, {
        ...current,
        crews: [...current.crews, record],
      }),
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { id: record.id, costCents },
  };
}

/** Sets post-harvest residue fate on a field. */
export function setStrawFate(
  state: FarmState,
  fieldId: string,
  fate: 'bale' | 'chop' | 'graze',
): HarvestResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  return {
    ok: true,
    state: {
      ...state,
      fields: state.fields.map((item) =>
        item.id === fieldId ? { ...item, strawFate: fate } : item,
      ),
    },
    data: { id: fieldId, costCents: 0 },
  };
}

/**
 * Releases one cart assignment (or every cart on an order) so the bounded cart
 * list is recoverable instead of filling permanently.
 */
export function releaseGrainCart(
  state: FarmState,
  orderId: string,
  cartId: string,
): HarvestResult {
  if (orderId.length === 0 && cartId.length === 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const current = logisticsFor(state);
  const remaining = current.carts.filter(
    (cart) =>
      !(
        (orderId.length === 0 || cart.orderId === orderId) &&
        (cartId.length === 0 || cart.cartId === cartId)
      ),
  );
  if (remaining.length === current.carts.length) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  return {
    ok: true,
    state: withLogistics(state, { ...current, carts: remaining }),
    data: {
      id: cartId.length > 0 ? cartId : orderId,
      costCents: 0,
    },
  };
}

/**
 * Cancels one custom-crew booking so a spent or abandoned window frees a slot
 * under the `MAX_CUSTOM_CREWS` cap. The fee already posted is not refunded.
 */
export function releaseCustomCrew(
  state: FarmState,
  crewId: string,
): HarvestResult {
  if (crewId.length === 0)
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  const current = logisticsFor(state);
  const crews = current.crews.filter(
    (crew) => crew.crewId !== crewId && crew.id !== crewId,
  );
  if (crews.length === current.crews.length) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  return {
    ok: true,
    state: withLogistics(state, { ...current, crews }),
    data: { id: crewId, costCents: 0 },
  };
}

/**
 * Consumes the booked acres of a custom crew that just covered a completed
 * hand harvest. Purpose: one paid crew can gate exactly the acres it was
 * priced for; the record is removed once nothing is left to cover.
 */
export function consumeCustomCrewCoverage(
  state: FarmState,
  cropId: string,
  day: number,
  requiredCrew: number,
  requiredAcres: number,
  yearIndex: number = state.clock.yearIndex,
): FarmState {
  const current = logisticsFor(state);
  let consumed = false;
  const crews: CustomCrewBooking[] = [];
  for (const crew of current.crews) {
    const covers =
      !consumed &&
      crew.cropId === cropId &&
      (crew.yearIndex ?? state.clock.yearIndex) === yearIndex &&
      (crew.crewSize ?? 0) >= requiredCrew &&
      (crew.bookedAcres ?? 0) >= requiredAcres &&
      day >= crew.startDay &&
      day < crew.startDay + crew.days;
    if (!covers) {
      crews.push(crew);
      continue;
    }
    consumed = true;
    const remainingAcres = (crew.bookedAcres ?? 0) - requiredAcres;
    if (remainingAcres >= 1) {
      crews.push({ ...crew, bookedAcres: remainingAcres });
    }
  }
  if (!consumed) return state;
  return withLogistics(state, { ...current, crews });
}

/**
 * Night prune for harvest logistics: retires expired crew windows (past their
 * calendar date or booked in an earlier crop year) and cart assignments whose
 * order has finished, so the 8/12 caps are recoverable across a full season.
 */
export function pruneHarvestLogisticsNight(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
  day: number = state.clock.day,
): FarmState {
  const current = logisticsFor(state);
  if (state.extendedSystems?.harvestLogistics === undefined) return state;
  const todayOrdinal = yearIndex * 365 + day;
  const crews = current.crews.filter((crew) => {
    const crewOrdinal = (crew.yearIndex ?? yearIndex) * 365 + crew.startDay;
    return crewOrdinal + crew.days > todayOrdinal;
  });
  const carts = current.carts.filter((cart) => {
    const order = state.workOrders.find((item) => item.id === cart.orderId);
    return (
      order !== undefined &&
      order.operation === 'harvest' &&
      !['complete', 'cancelled', 'failed'].includes(order.status)
    );
  });
  if (
    crews.length === current.crews.length &&
    carts.length === current.carts.length
  ) {
    return state;
  }
  return withLogistics(state, { ...current, carts, crews });
}

/**
 * Settlement re-check for a machine-path hand harvest: a hand-picked crop that
 * reaches completion without a covering crew is charged the published crew
 * rate so it can never settle free. Returns null when covered or when the crop
 * needs no hand crew.
 */
export function settleUncoveredHandHarvest(
  state: FarmState,
  cropId: string,
  acres: number,
  clock: SimClock,
  orderId: string,
): { readonly state: FarmState; readonly costCents: number } | null {
  const requirement = handHarvestLabourRequirementForCrop(cropId, acres);
  if (requirement === null) return null;
  if (
    handHarvestCrewCovered(
      state,
      cropId,
      clock.day,
      requirement.crewSize,
      acres,
      clock.yearIndex,
    )
  ) {
    return null;
  }
  const costCents = Math.max(
    1,
    Math.round(requirement.costCentsPerAcre * acres),
  );
  if (costCents <= 0) return null;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Hand harvest crew settlement (${orderId}) ${cropId}`,
    [
      {
        accountId: 'labor',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    costCents,
  };
}

/** Alerts for cart starvation and overlapping crew windows. */
export function harvestLogisticsAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
}[] {
  const current = logisticsFor(state);
  const cartAlerts = current.carts
    .filter((cart) => harvestStarvationRisk(state, cart.orderId) > 0.5)
    .map((cart) => ({
      id: `harvestlog:${cart.id}`,
      kind: 'event' as const,
      message: `Cart ${cart.cartId} may starve the combine`,
      severity: 'medium' as const,
      enablingTool: 'manage_harvest',
    }));
  const crewAlerts = current.crews.flatMap((crew, index) =>
    current.crews.slice(index + 1).flatMap((other) => {
      const crewOrdinal =
        (crew.yearIndex ?? state.clock.yearIndex) * 365 + crew.startDay;
      const otherOrdinal =
        (other.yearIndex ?? state.clock.yearIndex) * 365 + other.startDay;
      const overlaps =
        crewOrdinal < otherOrdinal + other.days &&
        otherOrdinal < crewOrdinal + crew.days;
      if (!overlaps) return [];
      const [first, second] = [crew, other].sort((left, right) =>
        compareCodeUnits(left.id, right.id),
      ) as [CustomCrewBooking, CustomCrewBooking];
      return [
        {
          id: `harvestlog:crew-overlap:${first.id}:${second.id}`,
          kind: 'event' as const,
          message: `Crew windows overlap: ${first.crewId} and ${second.crewId}`,
          severity: 'low' as const,
          enablingTool: 'manage_harvest',
        },
      ];
    }),
  );
  return [...cartAlerts, ...crewAlerts];
}
