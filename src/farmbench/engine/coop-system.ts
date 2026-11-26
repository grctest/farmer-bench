/** Settles cooperative patronage distributions and related member obligations. */
import type { CropCatalog } from '../catalog/schemas.ts';
import type { SimClock } from './clock.ts';
import {
  CONTRACTOR_CANCELLATION_PCT,
  cancellationPenaltyFromCostCents,
} from './contractor-capacity.ts';
import { coopFailureExposure } from './coop.ts';
import { applyCropWorkOrderCompletion } from './crop-completion.ts';
import {
  applyFieldOperationCompletion,
  applySprayWorkOrder,
} from './crop-operations.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { FarmState, ScheduledItemState } from './state/types.ts';

/** Calculates a member?s cooperative patronage distribution from eligible business. */
export function coopPatronageCents(
  netIncomeCents: number,
  patronageRate: number,
): number {
  return Math.max(0, Math.round(netIncomeCents * patronageRate));
}

/** Estimates the member loss caused by cooperative failure. */
export function coopFailureLossCents(equityCents: number): number {
  return equityCents;
}

/** Scheduled-item kind for a pending co-op capital call. */
export const COOP_CAPITAL_CALL_KIND = 'coop_capital_call';

/** Prefix flagging a co-op failure event for a crop year. */
export const COOP_FAILURE_PREFIX = 'coop_failure:';

/** Prefix marking a written-down co-op failure. */
export const COOP_FAILURE_WRITTEN_PREFIX = 'coop_failure_written:';

/** Replaces the applications list while preserving the funds seam. */
function withApplications(
  state: FarmState,
  applications: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: state.programsState?.funds ?? {},
    },
  };
}

// @lat: [[community-welfare#Community and welfare#Cooperatives]]
/** Settles scheduled co-op capital calls as cash into co-op equity. */
export function settleDueCoopCapitalCalls(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === COOP_CAPITAL_CALL_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day &&
      (item.amountCents ?? 0) > 0,
  );
  if (due.length === 0) return state;
  const coop = state.extendedSystems?.coop;
  if (coop === undefined) return state;
  let next = state;
  for (const item of due) {
    const callCents = item.amountCents ?? 0;
    const deferralKey = `coop_call_deferrals:${item.id}`;
    const deferrals = next.programsState?.funds?.[deferralKey] ?? 0;
    if (next.finance.cashCents < callCents && deferrals < 3) {
      const shiftedDay = Math.min(365, clock.day + 7);
      next = {
        ...next,
        scheduled: next.scheduled.map((scheduledItem) =>
          scheduledItem.id === item.id
            ? { ...scheduledItem, dueDay: shiftedDay }
            : scheduledItem,
        ),
        programsState: {
          applications: next.programsState?.applications ?? [],
          funds: {
            ...(next.programsState?.funds ?? {}),
            [deferralKey]: deferrals + 1,
          },
        },
        notices: [
          ...next.notices,
          {
            id: `NOTICE-COOP-CALL-DEFERRED-${item.id}-${deferrals}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'COOP_CAPITAL_CALL_DEFERRED',
            message: `Co-op capital call ${item.id} deferred to day ${shiftedDay}: insufficient cash`,
          },
        ],
      };
      continue;
    }
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Co-op capital call ${item.id}`,
      [
        {
          accountId: 'coop_equity',
          direction: 'debit',
          amountCents: callCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: callCents,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
      extendedSystems: {
        ...next.extendedSystems,
        coop: {
          ...coop,
          equityCents: coop.equityCents + callCents,
          capitalCallCents: (coop.capitalCallCents ?? 0) + callCents,
        },
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-COOP-CAPITAL-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COOP_CAPITAL_CALL',
          message: `Co-op capital call posted: ${callCents}c`,
        },
      ],
    };
  }
  return next;
}

/** Writes down co-op equity on a recorded failure event plus a loss notice. */
export function writeDownCoopFailure(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const coop = state.extendedSystems?.coop;
  if (coop === undefined || coop.equityCents <= 0) return state;
  const applications = state.programsState?.applications ?? [];
  const failures = applications.filter(
    (entry) =>
      entry.startsWith(COOP_FAILURE_PREFIX) &&
      entry === `${COOP_FAILURE_PREFIX}${clock.yearIndex}`,
  );
  if (failures.length === 0) return state;
  const writtenKey = `${COOP_FAILURE_WRITTEN_PREFIX}${clock.yearIndex}`;
  if (applications.includes(writtenKey)) return state;
  const exposure = coopFailureExposure({
    equityCents: coop.equityCents,
    unpaidCheckCents:
      state.programsState?.funds?.[`coop_unpaid_check_${clock.yearIndex}`] ?? 0,
  });
  // The ledger asset is the source of truth for what is actually at risk. A
  // capital call can already be booked there before state equity catches up,
  // so clear the whole balance; otherwise a stale coop_equity asset survives
  // the failure and inflates NAV.
  const writeDownCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'coop_equity'),
  );
  const ledger =
    writeDownCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Co-op failure write-down (${clock.yearIndex})`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: writeDownCents,
            },
            {
              accountId: 'coop_equity',
              direction: 'credit',
              amountCents: writeDownCents,
            },
          ],
        )
      : state.ledger;
  const next: FarmState = {
    ...state,
    ledger,
    notices: [
      ...state.notices,
      {
        id: `NOTICE-COOP-FAILURE-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'COOP_FAILURE',
        message: `Co-op failure: ${writeDownCents}c written down (exposure ${exposure.totalExposureCents}c, unpaid checks ${exposure.unpaidCheckExposedCents}c)`,
      },
    ],
  };
  return {
    ...withApplications(next, [...applications, writtenKey]),
    extendedSystems: {
      ...next.extendedSystems,
      coop: { ...coop, equityCents: 0 },
    },
  };
}

/** Scheduled-item kind used by booked custom-hire contractor work. */
export const CONTRACTOR_BOOKING_KIND = 'contractor_booking';

/** Single published cancellation rate for locked contractor bookings. */
export const CONTRACTOR_BOOKING_CANCELLATION_PCT = CONTRACTOR_CANCELLATION_PCT;

/** Small nonzero relevance floor for co-op, contract and diversified levers. */
export const BASELINE_OPPORTUNITY_RELEVANCE = 5;

/** Returns the forfeited penalty for cancelling a locked booking. */
export function contractorBookingCancellationCents(
  lockedCostCents: number,
): number {
  return cancellationPenaltyFromCostCents(lockedCostCents);
}

/** Bounded relevance used before a co-op/contract/diversified domain is active. */
export function coopOpportunityRelevance(active: boolean): number {
  return active ? 25 : BASELINE_OPPORTUNITY_RELEVANCE;
}

/** Zeroed-or-live diversified observation block emitted unconditionally. */
export function diversifiedObservationBlock(state: FarmState): {
  readonly active: boolean;
  readonly energySites: number;
  readonly digesters: number;
  readonly relevance: number;
} {
  const diversified = state.extendedSystems?.diversified;
  const energySites = diversified?.energySites.length ?? 0;
  const digesters = diversified?.digesters.length ?? 0;
  const active = energySites + digesters > 0;
  return {
    active,
    energySites,
    digesters,
    relevance: coopOpportunityRelevance(active),
  };
}

/** Inputs the Night settlement path needs to turn a booking into field work. */
export interface ContractorBookingEffectInput {
  readonly sprayProductId?: string;
  readonly sprayRateLPerAcre?: number;
  readonly plantCropId?: string;
  readonly seedUnits?: number;
  readonly seedUnit?: string;
  readonly crops?: CropCatalog;
}

/** Builds the completed work order described by a settled contractor booking. */
export function contractorBookingWorkOrder(
  item: ScheduledItemState,
  fieldId: string,
  acres: number,
  clock: SimClock,
  effectData?: WorkOrderState['effectData'],
): WorkOrderState {
  const service = item.productId ?? '';
  const operation =
    service === 'spraying'
      ? 'spray'
      : service === 'plant' || service === 'drill'
        ? 'plant'
        : service === 'till' || service === 'tiling'
          ? 'till'
          : 'haul';
  return {
    id: `WO-CONTRACTOR-${item.id}`,
    operation,
    fieldId,
    acres,
    machineId: 'CONTRACTOR',
    operatorId: 'CONTRACTOR',
    priority: 0,
    createdTick: clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: clock.ticks,
    lastProgressTick: clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...(effectData === undefined ? {} : { effectData }),
  };
}

/** Applies a booked contractor's real field effect when effect inputs exist. */
function contractorBookingFieldEffect(
  state: FarmState,
  item: ScheduledItemState,
  clock: SimClock,
  seed = 'farmbench',
  input: ContractorBookingEffectInput = {},
): FarmState {
  const field = state.fields.find(
    (candidate) => candidate.id === (item.supplierId ?? ''),
  );
  if (field === undefined) return state;
  const service = item.productId ?? '';
  if (service === 'spraying') {
    if (
      typeof input.sprayProductId !== 'string' ||
      input.sprayProductId.length === 0 ||
      !Number.isFinite(input.sprayRateLPerAcre) ||
      (input.sprayRateLPerAcre ?? 0) <= 0
    ) {
      return state;
    }
    const order = contractorBookingWorkOrder(
      item,
      field.id,
      field.acres,
      clock,
      {
        kind: 'spray_field',
        productId: input.sprayProductId,
        rateLPerAcre: input.sprayRateLPerAcre ?? 0,
      },
    );
    return applySprayWorkOrder(
      state,
      order,
      order.effectData as Extract<
        NonNullable<WorkOrderState['effectData']>,
        { readonly kind: 'spray_field' }
      >,
      clock,
      seed,
    );
  }
  if (service === 'plant' || service === 'drill') {
    const cropId = input.plantCropId ?? field.cropStand?.cropId;
    if (cropId === undefined || input.crops === undefined) return state;
    const order = contractorBookingWorkOrder(
      item,
      field.id,
      field.acres,
      clock,
      {
        kind: 'plant_crop',
        cropId,
        seedUnits: input.seedUnits ?? 0,
        seedUnit: input.seedUnit ?? 'seed',
        populationFactor: 1,
      },
    );
    return applyCropWorkOrderCompletion(
      state,
      order,
      input.crops,
      clock,
      undefined,
      seed,
    );
  }
  if (service === 'till' || service === 'tiling') {
    const order = contractorBookingWorkOrder(
      item,
      field.id,
      field.acres,
      clock,
    );
    return applyFieldOperationCompletion(state, order, clock, seed);
  }
  return state;
}

/** Charges due contractor bookings at Night and releases their capacity item. */
export function settleDueContractorBookings(
  state: FarmState,
  clock: SimClock,
  seed = 'farmbench',
  effectInput: ContractorBookingEffectInput = {},
): FarmState {
  const now = clock.yearIndex * 365 + clock.day;
  const due = state.scheduled.filter(
    (item) =>
      item.kind === CONTRACTOR_BOOKING_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay <= now &&
      (item.amountCents ?? 0) > 0,
  );
  let next = state;
  for (const item of due) {
    const noticeId = `NOTICE-CONTRACTOR-BOOKING-${item.id}`;
    if (next.notices.some((notice) => notice.id === noticeId)) continue;
    const costCents = item.amountCents ?? 0;
    const dueStamp = (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay;
    const deferralKey = `contractor_booking_deferrals:${item.id}`;
    const deferrals = next.programsState?.funds?.[deferralKey] ?? 0;
    // Stale bookings and bookings that exhaust the deferral cap expire once
    // with a specific notice; they never linger as a silent liability.
    if (
      now - dueStamp > 7 ||
      (next.finance.cashCents < costCents && deferrals >= 3)
    ) {
      next = {
        ...next,
        scheduled: next.scheduled.filter(
          (scheduled) => scheduled.id !== item.id,
        ),
        notices: [
          ...next.notices,
          {
            id: `NOTICE-CONTRACTOR-BOOKING-EXPIRED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'CONTRACTOR_BOOKING_EXPIRED',
            message: `Contractor booking ${item.id} expired unsettled after ${deferrals} deferral(s)`,
          },
        ],
      };
      continue;
    }
    if (next.finance.cashCents < costCents) {
      if (deferrals < 3) {
        next = {
          ...next,
          scheduled: next.scheduled.map((scheduled) =>
            scheduled.id === item.id
              ? { ...scheduled, dueDay: Math.min(365, clock.day + 1) }
              : scheduled,
          ),
          programsState: {
            applications: next.programsState?.applications ?? [],
            funds: {
              ...(next.programsState?.funds ?? {}),
              [deferralKey]: deferrals + 1,
            },
          },
          notices: [
            ...next.notices,
            {
              id: `NOTICE-CONTRACTOR-BOOKING-DEFERRED-${item.id}-${deferrals}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CONTRACTOR_BOOKING_DEFERRED',
              message: `Contractor booking ${item.id} deferred one day: insufficient cash`,
            },
          ],
        };
      }
      continue;
    }
    next = contractorBookingFieldEffect(next, item, clock, seed, effectInput);
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Contractor booking ${item.id}`,
      [
        {
          accountId: 'contractor_expense',
          direction: 'debit',
          amountCents: costCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: costCents },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      scheduled: next.scheduled.filter((scheduled) => scheduled.id !== item.id),
      notices: [
        ...next.notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CONTRACTOR_BOOKING_SETTLED',
          message: `Contractor booking ${item.id} settled for ${costCents}c`,
        },
      ],
    };
  }
  return next;
}
