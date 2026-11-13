/** Builds compact agent-visible observations and deltas from internal farm state. */
import {
  calendarDateFromRunDay,
  daylightHoursForRunDay,
  type Season,
  seasonForRunDay,
  type Weekday,
  weekdayForRunDay,
} from '../core/calendar.ts';
import { clockAtTick, type Phase } from './clock.ts';
import { buildFinancialReport } from './financial-report.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import { terminalNavCents } from './state/nav.ts';
import type {
  EventState,
  FarmState,
  HerdState,
  ObligationState,
  ScheduledItemState,
} from './state/types.ts';
// REALISM: I begin (observability surfacing; pure readers only)
import { buildZoneAlerts, type ZoneAlert } from './zone-observability.ts';

// REALISM: I end

const DAYS_PER_CROP_YEAR = 365;
const TERMINAL_WORK_ORDER_STATUSES = new Set([
  'complete',
  'cancelled',
  'failed',
]);

/** Structured field observation exchanged between observe callers. */
export interface FieldObservation {
  readonly id: string;
  readonly acres: number;
  readonly trafficable: boolean;
  readonly soilWaterMm: number;
  readonly soilTemperatureC: number;
  readonly gddAccrued: number;
  readonly crop?: {
    readonly id: string;
    readonly stage: string;
  };
}

/** Named herd observation variant used across observe. */
export type HerdObservation = Pick<HerdState, 'id' | 'speciesId' | 'head'> &
  Partial<Pick<HerdState, 'feedReserveKg' | 'healthPct' | 'waterReserveL'>>;

/** Named work order observation variant used across observe. */
export type WorkOrderObservation = Pick<
  WorkOrderState,
  'id' | 'operation' | 'fieldId' | 'status' | 'progressPct' | 'pausedReason'
> & {
  // REALISM: I begin (additive; absent in standard)
  readonly zoneId?: string;
  readonly zoneProgress?: Readonly<Record<string, number>>;
  readonly doneAcres?: number;
  // REALISM: I end
};

/** Structured alert observation exchanged between observe callers. */
export interface AlertObservation {
  readonly id: string;
  readonly kind: 'event' | 'work_order';
  readonly message: string;
  readonly severity?: EventState['severity'];
  readonly status?: WorkOrderState['status'];
  readonly expiresAtTick?: number;
}

/** Structured notice observation exchanged between observe callers. */
export interface NoticeObservation {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly day: number;
  readonly phase: Phase;
  /** Calendar date resolved from the run clock for this notice. */
  readonly date?: DateObservation;
}

/** Resolved crop-year date fields safe to show to an agent. */
export interface DateObservation {
  readonly yearIndex: number;
  readonly runDay: number;
  readonly month: number;
  readonly calendarDay: number;
  readonly iso: string;
  readonly weekday: Weekday;
  readonly season: Season;
  readonly phase: Phase;
  readonly daylightHours: number;
}

/** Structured deadline observation exchanged between observe callers. */
export interface DeadlineObservation {
  readonly id: string;
  readonly kind: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  readonly amountCents: number | null;
}

/** Structured day posting observation exchanged between observe callers. */
export interface DayPostingObservation {
  readonly id: string;
  readonly memo: string;
  readonly phase: Phase;
  readonly tick: number;
  readonly entries: FarmState['ledger']['postings'][number]['entries'];
}

/** Named day event observation variant used across observe. */
export type DayEventObservation = Pick<
  EventState,
  'id' | 'eventId' | 'name' | 'phase' | 'severity'
>;

/** One current-day provider/tool interaction summary, never future data. */
export interface TranscriptObservation {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  readonly promptFingerprint?: string;
}

/** Structured settled-settlement line for obligations due on the previous day. */
export interface DueYesterdayObservation {
  readonly id: string;
  readonly kind: string;
  readonly dueDay: number;
  readonly amountCents: number | null;
}

/** Structured harvest line recorded on the previous day. */
export interface HarvestYesterdayObservation {
  readonly cropId: string;
  readonly bushels: number;
  readonly acres: number;
}

/** Structured day result observation exchanged between observe callers. */
export interface DayResultObservation {
  readonly yearIndex: number;
  readonly day: number;
  readonly postingCount: number;
  readonly revenueCents: number;
  readonly expensesCents: number;
  readonly netCents: number;
  readonly events: readonly DayEventObservation[];
  readonly notices: readonly NoticeObservation[];
  readonly completedWorkOrders: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly acres: number;
  }[];
  /** Non-complete order outcomes from the previous day, when any occurred. */
  readonly failedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly cancelledWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly pausedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly status: WorkOrderState['status'];
    readonly reason: string | null;
  }[];
  /**
   * Obligations and scheduled settlements that came due on the previous day
   * (non-order outcomes beyond postings and P&L). Day-only obligation
   * coordinates match the previous run-day; scheduled items additionally
   * match the previous crop year.
   */
  readonly dueYesterday?: readonly DueYesterdayObservation[];
  /** Harvest log lines recorded on the previous day. */
  readonly harvestsYesterday?: readonly HarvestYesterdayObservation[];
}

/** Structured observation exchanged between observe callers. */
export interface Observation {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly tick: number;
  readonly date: DateObservation;
  readonly cashCents: number;
  readonly fieldCount: number;
  readonly workOrderCount: number;
  readonly noticeCount: number;
  readonly notices: readonly NoticeObservation[];
  readonly workOrderIds: readonly string[];
  readonly finance: {
    readonly cashCents: number;
    readonly debtCents: number;
    readonly operatingLineCents: number;
    /**
     * Operator-visible per-run NAV snapshot for telemetry dashboards.
     * Optional so hand-built observations (delegation paths) keep compiling;
     * buildObservation always populates it.
     */
    readonly navCents?: number;
  };
  readonly fields: readonly FieldObservation[];
  readonly herds: readonly HerdObservation[];
  readonly workOrders: readonly WorkOrderObservation[];
  readonly alerts: readonly AlertObservation[];
  readonly deadlines: readonly DeadlineObservation[];
  readonly yesterday?: DayResultObservation;
  readonly activity: {
    readonly postings: readonly DayPostingObservation[];
    readonly events: readonly DayEventObservation[];
    /** Recorded interactions from the current day only, when supplied. */
    readonly transcript?: readonly TranscriptObservation[];
  };
  /** Present when a partial-observability level transformed this view. */
  readonly observability?: {
    readonly level: string;
    readonly notes: readonly string[];
  };
}

/** Structured observation options exchanged between observe callers. */
export interface ObservationOptions {
  readonly includeYesterday?: boolean;
  /** Session transcript entries; only entries for the current day are exposed. */
  readonly transcript?: readonly TranscriptObservation[];
}

/** Structured record changes exchanged between observe callers. */
export interface RecordChanges<T> {
  readonly added: readonly T[];
  readonly changed: readonly T[];
  readonly removedIds: readonly string[];
}

/** Structured observation delta exchanged between observe callers. */
export interface ObservationDelta {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly date: DateObservation;
  readonly fromTick: number;
  readonly toTick: number;
  readonly workOrderCountDelta?: number;
  readonly noticeCountDelta?: number;
  readonly financeDelta?: {
    readonly cashCents?: number;
    readonly debtCents?: number;
    readonly operatingLineCents?: number;
    readonly navCents?: number;
  };
  readonly changes?: {
    readonly fields?: RecordChanges<FieldObservation>;
    readonly herds?: RecordChanges<HerdObservation>;
    readonly workOrders?: RecordChanges<WorkOrderObservation>;
    readonly alerts?: RecordChanges<AlertObservation>;
    readonly notices?: RecordChanges<NoticeObservation>;
    readonly deadlines?: RecordChanges<DeadlineObservation>;
    readonly postings?: RecordChanges<DayPostingObservation>;
    readonly events?: RecordChanges<DayEventObservation>;
  };
}

/** Builds an agent-visible summary without exposing internal or operator-only state. */
export function buildObservation(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  const { clock } = state;
  const fields = state.fields
    .map((field) => ({
      id: field.id,
      acres: field.acres,
      trafficable: field.trafficable,
      soilWaterMm: field.soil.waterMm,
      soilTemperatureC: field.soil.temperatureC,
      gddAccrued: field.gddAccrued,
      ...(field.cropStand === undefined
        ? {}
        : {
            crop: {
              id: field.cropStand.cropId,
              stage: field.cropStand.stage,
            },
          }),
    }))
    .sort(byId);
  const herds = state.livestock
    .map((herd) => ({
      id: herd.id,
      speciesId: herd.speciesId,
      head: herd.head,
      ...(herd.feedReserveKg === undefined
        ? {}
        : { feedReserveKg: herd.feedReserveKg }),
      ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
      ...(herd.waterReserveL === undefined
        ? {}
        : { waterReserveL: herd.waterReserveL }),
    }))
    .sort(byId);
  const workOrders = state.workOrders
    .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
    .map(
      (order): WorkOrderObservation => ({
        id: order.id,
        operation: order.operation,
        fieldId: order.fieldId,
        status: order.status,
        progressPct: order.progressPct,
        pausedReason: order.pausedReason,
        // REALISM: I begin (additive zone truth; absent in standard)
        ...((
          order as WorkOrderState & {
            readonly zoneId?: string;
            readonly zoneProgress?: Readonly<Record<string, number>>;
            readonly zoneAcres?: number;
            readonly coverage?: { readonly doneAcres: number };
          }
        ).zoneId === undefined
          ? {}
          : {
              zoneId: (order as { readonly zoneId?: string }).zoneId,
            }),
        ...((order as { readonly zoneProgress?: unknown }).zoneProgress ===
        undefined
          ? {}
          : {
              zoneProgress: (
                order as {
                  readonly zoneProgress: Readonly<Record<string, number>>;
                }
              ).zoneProgress,
            }),
        ...((order as { readonly coverage?: { readonly doneAcres: number } })
          .coverage === undefined
          ? {}
          : {
              doneAcres: (
                order as {
                  readonly coverage: { readonly doneAcres: number };
                }
              ).coverage.doneAcres,
            }),
        // REALISM: I end
      }),
    )
    .sort(byId);
  const activeEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
  const alerts: AlertObservation[] = [
    ...activeEvents.map((event) => ({
      id: `event:${event.id}`,
      kind: 'event' as const,
      message: event.name,
      severity: event.severity,
      expiresAtTick: event.expiresAtTick,
    })),
    ...workOrders
      .filter(
        (order) =>
          order.status === 'paused_weather' ||
          order.status === 'paused_operator',
      )
      .map((order) => ({
        id: `work_order:${order.id}`,
        kind: 'work_order' as const,
        message: order.pausedReason ?? order.status,
        status: order.status,
      })),
  ].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  // REALISM: I begin (additive briefing deltas with cause chains; empty in standard)
  const zoneAlerts: AlertObservation[] = buildZoneAlerts(state).map(
    (alert) => ({
      id: alert.id,
      kind: 'event' as const,
      message: `[${alert.type}] ${alert.message} Cause: ${alert.causeChain.join(' <- ')}`,
      severity:
        alert.severity === 'critical'
          ? 'high'
          : alert.severity === 'warn'
            ? 'medium'
            : 'low',
    }),
  );
  const allAlerts = [...alerts, ...zoneAlerts].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  // REALISM: I end
  const deadlines = [
    ...state.obligations.map((obligation) =>
      obligationDeadline(obligation, clock.yearIndex, clock.day),
    ),
    ...state.scheduled.map((item) =>
      scheduledDeadline(item, clock.yearIndex, clock.day),
    ),
  ]
    .filter((deadline) => deadline.daysUntil <= 3)
    .sort(
      (left, right) => left.daysUntil - right.daysUntil || byId(left, right),
    );
  const notices = state.notices
    .map(
      (notice): NoticeObservation => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        phase: notice.phase,
        date: resolveDate(state.clock.yearIndex, notice.day, notice.phase),
      }),
    )
    .sort(byId);

  const dayEvents = state.events
    .filter(
      (event) =>
        event.startTick <= clock.ticks &&
        event.yearIndex === clock.yearIndex &&
        event.day === clock.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const postings = state.ledger.postings
    .filter((posting) => {
      const postingClock = clockAtTick(posting.tick);
      return (
        posting.tick <= clock.ticks &&
        postingClock.yearIndex === clock.yearIndex &&
        postingClock.day === clock.day
      );
    })
    .map(
      (posting): DayPostingObservation => ({
        id: posting.id,
        memo: posting.memo,
        phase: posting.phase,
        tick: posting.tick,
        entries: posting.entries,
      }),
    );
  const yesterday =
    options.includeYesterday === false ? undefined : previousDayResult(state);
  const transcript =
    options.transcript === undefined
      ? undefined
      : options.transcript
          .filter(
            (entry) =>
              entry.tick <= clock.ticks &&
              clockAtTick(entry.tick).yearIndex === clock.yearIndex &&
              clockAtTick(entry.tick).day === clock.day,
          )
          .map((entry) => ({ ...entry, toolCalls: [...entry.toolCalls] }));

  return {
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    tick: clock.ticks,
    date: resolveDate(clock.yearIndex, clock.day, clock.phase),
    cashCents: state.finance.cashCents,
    fieldCount: state.fields.length,
    workOrderCount: workOrders.length,
    noticeCount: state.notices.length,
    notices,
    workOrderIds: workOrders.map((order) => order.id),
    finance: {
      cashCents: state.finance.cashCents,
      debtCents: state.finance.debtCents,
      operatingLineCents: state.finance.operatingLineCents,
      /** Operator-visible per-run NAV snapshot for telemetry dashboards. */
      navCents: terminalNavCents(state),
    },
    fields,
    herds,
    workOrders,
    alerts: allAlerts,
    deadlines,
    ...(yesterday === undefined ? {} : { yesterday }),
    activity: {
      postings,
      events: dayEvents,
      ...(transcript === undefined ? {} : { transcript }),
    },
  };
}

/** Resolves a run-day coordinate into the published crop-year calendar. */
export function resolveDate(
  yearIndex: number,
  runDay: number,
  phase: Phase,
): DateObservation {
  const calendar = calendarDateFromRunDay(runDay);
  return {
    yearIndex,
    runDay,
    month: calendar.month,
    calendarDay: calendar.day,
    iso: `${2026 + yearIndex}-${String(calendar.month).padStart(2, '0')}-${String(
      calendar.day,
    ).padStart(2, '0')}`,
    weekday: weekdayForRunDay(runDay, yearIndex),
    season: seasonForRunDay(runDay),
    phase,
    daylightHours: Math.round(daylightHoursForRunDay(runDay) * 10) / 10,
  };
}

/**
 * Builds a date-resolved Morning-style briefing. Notices keep their original
 * run-day coordinate plus the resolved calendar date, so no history is hidden.
 */
export function buildBriefing(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  return buildObservation(state, options);
}

/** Returns the full observation for a new day, otherwise only changed records. */
export function observationDelta(
  previous: Observation | null,
  current: Observation,
): Observation | ObservationDelta {
  if (
    previous === null ||
    previous.yearIndex !== current.yearIndex ||
    previous.day !== current.day
  ) {
    return current;
  }

  const financeDelta = {
    ...(previous.finance.cashCents === current.finance.cashCents
      ? {}
      : {
          cashCents: current.finance.cashCents - previous.finance.cashCents,
        }),
    ...(previous.finance.debtCents === current.finance.debtCents
      ? {}
      : {
          debtCents: current.finance.debtCents - previous.finance.debtCents,
        }),
    ...(previous.finance.operatingLineCents ===
    current.finance.operatingLineCents
      ? {}
      : {
          operatingLineCents:
            current.finance.operatingLineCents -
            previous.finance.operatingLineCents,
        }),
    ...(previous.finance.navCents === current.finance.navCents
      ? {}
      : {
          navCents:
            (current.finance.navCents ?? 0) - (previous.finance.navCents ?? 0),
        }),
  };
  const changes = {
    ...optionalChanges('fields', previous.fields, current.fields),
    ...optionalChanges('herds', previous.herds, current.herds),
    ...optionalChanges('workOrders', previous.workOrders, current.workOrders),
    ...optionalChanges('alerts', previous.alerts, current.alerts),
    ...optionalChanges('notices', previous.notices, current.notices),
    ...optionalChanges('deadlines', previous.deadlines, current.deadlines),
    ...optionalChanges(
      'postings',
      previous.activity.postings,
      current.activity.postings,
    ),
    ...optionalChanges(
      'events',
      previous.activity.events,
      current.activity.events,
    ),
  };

  return {
    yearIndex: current.yearIndex,
    day: current.day,
    phase: current.phase,
    date: current.date,
    fromTick: previous.tick,
    toTick: current.tick,
    ...(previous.workOrderCount === current.workOrderCount
      ? {}
      : {
          workOrderCountDelta: current.workOrderCount - previous.workOrderCount,
        }),
    ...(previous.noticeCount === current.noticeCount
      ? {}
      : { noticeCountDelta: current.noticeCount - previous.noticeCount }),
    ...(Object.keys(financeDelta).length === 0 ? {} : { financeDelta }),
    ...(Object.keys(changes).length === 0 ? {} : { changes }),
  };
}

/** Obligation deadline. */
function obligationDeadline(
  obligation: ObligationState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  return {
    id: `obligation:${obligation.id}`,
    kind: obligation.kind,
    dueYearIndex: yearIndex,
    dueDay: obligation.dueDay,
    daysUntil: obligation.dueDay - day,
    amountCents: obligation.amountCents,
  };
}

/** Previous day result. */
function previousDayResult(state: FarmState): DayResultObservation | undefined {
  const currentAbsoluteDay =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day - 1;
  if (state.clock.phase !== 'morning' || currentAbsoluteDay === 0) {
    return undefined;
  }
  const previousAbsoluteDay = currentAbsoluteDay - 1;
  const previousDate = {
    yearIndex: Math.floor(previousAbsoluteDay / DAYS_PER_CROP_YEAR),
    day: (previousAbsoluteDay % DAYS_PER_CROP_YEAR) + 1,
  };
  const previousPostings = state.ledger.postings.filter((posting) => {
    const postingClock = clockAtTick(posting.tick);
    return (
      postingClock.yearIndex === previousDate.yearIndex &&
      postingClock.day === previousDate.day
    );
  });
  const events = state.events
    .filter(
      (event) =>
        event.yearIndex === previousDate.yearIndex &&
        event.day === previousDate.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const completedWorkOrders = state.workOrders
    .filter((order) => {
      if (order.status !== 'complete' || order.lastProgressTick === null) {
        return false;
      }
      const completedClock = clockAtTick(order.lastProgressTick);
      return (
        completedClock.yearIndex === previousDate.yearIndex &&
        completedClock.day === previousDate.day
      );
    })
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      acres: order.acres,
    }))
    .sort(byId);
  const notices = state.notices
    .filter((notice) => notice.day === previousDate.day)
    .map(
      (notice): NoticeObservation => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        phase: notice.phase,
        date: resolveDate(previousDate.yearIndex, notice.day, notice.phase),
      }),
    )
    .sort(byId);
  const workOrderOnPreviousDay = (order: WorkOrderState) => {
    const tick = order.lastProgressTick ?? order.createdTick;
    const orderClock = clockAtTick(tick);
    return (
      orderClock.yearIndex === previousDate.yearIndex &&
      orderClock.day === previousDate.day
    );
  };
  const failedWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'failed' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const cancelledWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'cancelled' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const pausedWorkOrders = state.workOrders
    .filter(
      (order) =>
        (order.status === 'paused_weather' ||
          order.status === 'paused_operator') &&
        order.pausedDay === previousDate.day,
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      status: order.status,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const financials = buildFinancialReport(state, {
    fromAbsoluteDay: previousAbsoluteDay,
    toAbsoluteDay: previousAbsoluteDay,
  });
  const dueYesterday = [
    ...state.obligations
      .filter((obligation) => obligation.dueDay === previousDate.day)
      .map(
        (obligation): DueYesterdayObservation => ({
          id: `obligation:${obligation.id}`,
          kind: obligation.kind,
          dueDay: obligation.dueDay,
          amountCents: obligation.amountCents,
        }),
      ),
    ...state.scheduled
      .filter(
        (item) =>
          (item.dueYearIndex ?? state.clock.yearIndex) ===
            previousDate.yearIndex && item.dueDay === previousDate.day,
      )
      .map(
        (item): DueYesterdayObservation => ({
          id: `scheduled:${item.id}`,
          kind: item.kind,
          dueDay: item.dueDay,
          amountCents: item.amountCents,
        }),
      ),
  ].sort(byId);
  const harvestsYesterday = (state.harvestLog ?? [])
    .filter(
      (entry) =>
        entry.yearIndex === previousDate.yearIndex &&
        entry.day === previousDate.day,
    )
    .map(
      (entry): HarvestYesterdayObservation => ({
        cropId: entry.cropId,
        bushels: entry.bushels,
        acres: entry.acres,
      }),
    )
    .sort((left, right) => left.cropId.localeCompare(right.cropId));
  return {
    ...previousDate,
    postingCount: previousPostings.length,
    revenueCents: financials.revenueCents,
    expensesCents: financials.expensesCents,
    netCents: financials.netCents,
    events,
    notices,
    completedWorkOrders,
    ...(failedWorkOrders.length === 0 ? {} : { failedWorkOrders }),
    ...(cancelledWorkOrders.length === 0 ? {} : { cancelledWorkOrders }),
    ...(pausedWorkOrders.length === 0 ? {} : { pausedWorkOrders }),
    ...(dueYesterday.length === 0 ? {} : { dueYesterday }),
    ...(harvestsYesterday.length === 0 ? {} : { harvestsYesterday }),
  };
}

/** Scheduled deadline. */
function scheduledDeadline(
  item: ScheduledItemState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  const dueYearIndex = item.dueYearIndex ?? yearIndex;
  return {
    id: `scheduled:${item.id}`,
    kind: item.kind,
    dueYearIndex,
    dueDay: item.dueDay,
    daysUntil:
      (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + item.dueDay - day,
    amountCents: item.amountCents,
  };
}

function optionalChanges<
  K extends keyof NonNullable<ObservationDelta['changes']>,
  T extends { readonly id: string },
>(key: K, previous: readonly T[], current: readonly T[]) {
  const changes = recordChanges(previous, current);
  return changes === undefined ? {} : { [key]: changes };
}

function recordChanges<T extends { readonly id: string }>(
  previous: readonly T[],
  current: readonly T[],
): RecordChanges<T> | undefined {
  const previousById = new Map(previous.map((record) => [record.id, record]));
  const currentById = new Map(current.map((record) => [record.id, record]));
  const added = current.filter((record) => !previousById.has(record.id));
  const changed = current.filter((record) => {
    const oldRecord = previousById.get(record.id);
    return (
      oldRecord !== undefined &&
      JSON.stringify(oldRecord) !== JSON.stringify(record)
    );
  });
  const removedIds = previous
    .filter((record) => !currentById.has(record.id))
    .map((record) => record.id);
  if (added.length === 0 && changed.length === 0 && removedIds.length === 0) {
    return undefined;
  }
  return { added, changed, removedIds };
}

/** Alert priority. */
function alertPriority(alert: AlertObservation): number {
  if (alert.severity === 'high') return 0;
  if (alert.severity === 'medium') return 1;
  if (alert.severity === 'low') return 2;
  return 3;
}

/** By id. */
function byId(left: { readonly id: string }, right: { readonly id: string }) {
  return left.id.localeCompare(right.id);
}

// REALISM: I begin (quiet-day wake triggers; pure readers only)

/** Multi-day sleep interrupt mode. `critical` wakes early on critical zone/pen events. */
export type WakeInterrupt = 'critical' | 'none';

/**
 * Wake-worthy alerts for a multi-day sleep: critical `ZONE_STRESS_ALERT`,
 * critical `PEN_HEALTH_ALERT`, or any `WITHDRAWAL_ACTIVE` (sale-blocking).
 * Single-phase sleeps are unchanged and never consult this list.
 */
export function criticalWakeAlerts(state: FarmState): readonly ZoneAlert[] {
  return buildZoneAlerts(state).filter(
    (alert) =>
      (alert.type === 'ZONE_STRESS_ALERT' && alert.severity === 'critical') ||
      (alert.type === 'PEN_HEALTH_ALERT' && alert.severity === 'critical') ||
      alert.type === 'WITHDRAWAL_ACTIVE',
  );
}

/**
 * Returns true when a multi-day sleep with the given interrupt mode must wake
 * early for the supplied zone alerts. `interrupt: 'none'` never wakes;
 * single-phase sleeps never consult this helper.
 */
export function shouldWakeEarlyForAlerts(
  alerts: readonly ZoneAlert[],
  interrupt: WakeInterrupt = 'critical',
): boolean {
  if (interrupt === 'none') return false;
  return alerts.some(
    (alert) =>
      (alert.type === 'ZONE_STRESS_ALERT' && alert.severity === 'critical') ||
      (alert.type === 'PEN_HEALTH_ALERT' && alert.severity === 'critical') ||
      alert.type === 'WITHDRAWAL_ACTIVE',
  );
}

/**
 * Morning `quiet_day_hint`: non-null only when nothing needs doing — no
 * unfinished work orders, no near-term (<=3d) obligation/scheduled deadlines,
 * and no warn-or-worse zone/pen alerts. Pure reader; never mutates state.
 */
export function quietDayHint(state: FarmState): string | null {
  const unfinished = state.workOrders.some(
    (order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status),
  );
  if (unfinished) return null;
  const nearDeadline =
    state.obligations.some(
      (obligation) => obligation.dueDay - state.clock.day <= 3,
    ) ||
    state.scheduled.some((item) => {
      const dueYear = item.dueYearIndex ?? state.clock.yearIndex;
      const daysUntil =
        (dueYear - state.clock.yearIndex) * DAYS_PER_CROP_YEAR +
        item.dueDay -
        state.clock.day;
      return daysUntil <= 3;
    });
  if (nearDeadline) return null;
  const noisy = buildZoneAlerts(state).some(
    (alert) => alert.severity === 'warn' || alert.severity === 'critical',
  );
  if (noisy) return null;
  return 'Quiet day: no scheduled events, running work orders or near-term deadlines.';
}

// REALISM: I end
