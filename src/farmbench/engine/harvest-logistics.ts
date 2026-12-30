/**
 * Harvest logistics: grain-cart assignment, custom crews and straw/stover
 * fate. Records are advisory/bounded; they do not replace the scheduler.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { HandHarvestLabourRequirement } from './scheduler/capacity.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crop-operations#Crop operations#Harvest logistics]]
/** Published cart and crew capacities. */
export const CART_CAPACITY_BU = 250;
export const COMBINE_THROUGHPUT_BU_H = 900;
export const CUSTOM_CREW_COST_CENTS_PER_DAY = 45_000;
export const MAX_CUSTOM_CREWS = 8;
export const MAX_CART_ASSIGNMENTS = 12;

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

function withLogistics(
  state: FarmState,
  value: HarvestLogisticsState,
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, harvestLogistics: value },
  };
}

/** Assigns a grain cart to an order; small carts starve the combine. */
export function assignGrainCart(
  state: FarmState,
  orderId: string,
  cartId: string,
  cartCapacityBu = CART_CAPACITY_BU,
): HarvestResult {
  const order = state.workOrders.find((item) => item.id === orderId);
  if (order === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (!Number.isFinite(cartCapacityBu) || cartCapacityBu < 1) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const current = logisticsFor(state);
  if (current.carts.length >= MAX_CART_ASSIGNMENTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const starvationRisk = Math.max(
    0,
    Math.min(1, 1 - cartCapacityBu / COMBINE_THROUGHPUT_BU_H),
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
                    sinceDay:
                      lot.stagedExposure?.sinceDay ?? state.clock.day,
                    nightsPriced: lot.stagedExposure?.nightsPriced ?? 0,
                    covered: lot.stagedExposure?.covered ?? false,
                    verminControlled:
                      lot.stagedExposure?.verminControlled ?? false,
                    ...(lot.stagedExposure?.coveredYearIndex === undefined
                      ? {}
                      : {
                          coveredYearIndex:
                            lot.stagedExposure.coveredYearIndex,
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
    bookingDays < 1
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (current.crews.length >= MAX_CUSTOM_CREWS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (
    current.crews.some(
      (crew) =>
        startDay < crew.startDay + crew.days &&
        crew.startDay < startDay + bookingDays,
    )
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
    .filter((cart) => cart.starvationRisk > 0.5)
    .map((cart) => ({
      id: `harvestlog:${cart.id}`,
      kind: 'event' as const,
      message: `Cart ${cart.cartId} may starve the combine`,
      severity: 'medium' as const,
      enablingTool: 'manage_harvest',
    }));
  const crewAlerts = current.crews.flatMap((crew, index) =>
    current.crews.slice(index + 1).flatMap((other) => {
      const overlaps =
        crew.startDay < other.startDay + other.days &&
        other.startDay < crew.startDay + crew.days;
      if (!overlaps) return [];
      const [first, second] = [crew, other].sort((left, right) =>
        left.id.localeCompare(right.id),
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
