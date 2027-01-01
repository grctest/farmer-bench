/**
 * Daily operations logbook and audit-readiness records.
 *
 * Entries are additive and bounded: a run with no entries keeps its existing
 * state and hashes. The log records what an operator actually filed, so an
 * inspection can sample the agent's own evidence rather than a background flag.
 */
import { clockAtTick, type SimClock } from './clock.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Records and logbooks]]
/** Upper bound on retained operations-log entries. */
export const MAX_OPERATIONS_LOG_ENTRIES = 120;
/** Upper bound on due-record alerts in one observation. */
export const MAX_DUE_RECORD_ALERTS = 12;
/** Work-order operations that leave a traceable field record when completed. */
export const RECORDABLE_OPERATIONS = [
  'plant',
  'spray',
  'fertilize',
  'harvest',
  'till',
] as const;

/** Published labour rate used to price a missing field record. */
export const MISSING_RECORD_LABOUR_CENTS_PER_HOUR = 1500;
/** Published rework hours for one missing-record finding. */
export const MISSING_RECORD_REWORK_HOURS = 2;
/** Ceiling on the priced re-filing cost, however many findings fired. */
export const MAX_MISSING_RECORD_COST_CENTS = 5000;

/** One bounded daily operations-log entry. */
export interface OperationsLogEntryState {
  readonly id: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
  readonly actor: string;
  readonly action: string;
  readonly targetId?: string;
  /** Work order whose completion produced the entry, when machine-filed. */
  readonly workOrderId?: string;
  readonly note?: string;
  readonly filedByAgent: boolean;
}

/** Bounded published re-filing cost for a count of missing-record findings. */
export function missingRecordCostCents(findings: number): number {
  if (!Number.isFinite(findings) || findings <= 0) return 0;
  const hours = Math.min(Math.floor(findings), 2) * MISSING_RECORD_REWORK_HOURS;
  return Math.min(
    MAX_MISSING_RECORD_COST_CENTS,
    hours * MISSING_RECORD_LABOUR_CENTS_PER_HOUR,
  );
}

/** Augmentation: the logbook is optional and canonically omitted when absent. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly operationsLog?: readonly OperationsLogEntryState[];
  }
}

/** Input accepted by the logbook tool and the command-emission path. */
export interface FileLogInput {
  readonly action: string;
  readonly actor?: string | undefined;
  readonly targetId?: string | undefined;
  readonly note?: string | undefined;
  readonly workOrderId?: string | undefined;
}

/** Appends one bounded entry to the operations log. */
export function appendOperationsLogEntry(
  state: FarmState,
  entry: OperationsLogEntryState,
): FarmState {
  const log = state.extendedSystems?.operationsLog ?? [];
  const next = [...log, entry].slice(-MAX_OPERATIONS_LOG_ENTRIES);
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, operationsLog: next },
  };
}

/**
 * Machine-filed entry for a completed recordable work order, or null when the
 * order is not yet complete or leaves no field record. The work-order id is
 * carried so a completion can be deduplicated against an existing entry.
 */
function autoLogEntryForWorkOrder(
  order: WorkOrderState,
): OperationsLogEntryState | null {
  if (
    order.status !== 'complete' ||
    !(RECORDABLE_OPERATIONS as readonly string[]).includes(order.operation)
  ) {
    return null;
  }
  // The entry describes the work, so it is dated at the work's completion
  // tick, not at the later read/verify day that materialises it.
  const completedClock = clockAtTick(
    order.lastProgressTick ?? order.createdTick,
  );
  return {
    id: `LOG-${completedClock.yearIndex}-${completedClock.day}-${order.id}`,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    phase: completedClock.phase,
    actor: 'owner',
    action: order.operation,
    ...(order.fieldId.length === 0 ? {} : { targetId: order.fieldId }),
    workOrderId: order.id,
    filedByAgent: false,
  };
}

/**
 * Recordable work orders without a matching machine-filed entry. Derived from
 * work-order truth so a completion that bypassed the file path still leaves a
 * traceable record instead of an invisible gap.
 */
export function autoLoggedEntries(
  state: FarmState,
): readonly OperationsLogEntryState[] {
  const present = new Set(
    (state.extendedSystems?.operationsLog ?? [])
      .filter(
        (entry) =>
          entry.workOrderId !== undefined &&
          (RECORDABLE_OPERATIONS as readonly string[]).includes(entry.action),
      )
      .map((entry) => entry.workOrderId)
      .filter((id): id is string => id !== undefined),
  );
  return state.workOrders
    .filter((order) => !present.has(order.id))
    .flatMap((order) => {
      const entry = autoLogEntryForWorkOrder(order);
      return entry === null ? [] : [entry];
    });
}

/** Materialises derived work-order records into state, at most once per order. */
export function withAutoRecordedWorkOrders(state: FarmState): FarmState {
  return autoLoggedEntries(state).reduce(
    (next, entry) => appendOperationsLogEntry(next, entry),
    state,
  );
}

/**
 * The completion hook used by work-order paths: appends one bounded,
 * machine-filed entry for a recordable order and never duplicates one.
 */
export function recordCompletedWorkOrder(
  state: FarmState,
  order: WorkOrderState,
): FarmState {
  const entry = autoLogEntryForWorkOrder(order);
  if (entry === null) return state;
  const already = (state.extendedSystems?.operationsLog ?? []).some(
    (existing) =>
      existing.workOrderId === order.id &&
      (RECORDABLE_OPERATIONS as readonly string[]).includes(existing.action),
  );
  return already ? state : appendOperationsLogEntry(state, entry);
}

/** Filed actions visible to verification; an empty log yields an empty list. */
export function loggedActionsFor(state: FarmState): readonly string[] {
  return (state.extendedSystems?.operationsLog ?? []).map(
    (entry) => entry.action,
  );
}

/** Work-order ids whose retained entry carries a bound record for an action. */
export function loggedWorkOrderIdsFor(
  state: FarmState,
  action?: string,
): readonly string[] {
  return (state.extendedSystems?.operationsLog ?? [])
    .filter(
      (entry) =>
        entry.workOrderId !== undefined &&
        (action === undefined || entry.action === action),
    )
    .map((entry) => entry.workOrderId)
    .filter((id): id is string => id !== undefined);
}

/**
 * Work-order ids whose retained entry is an agent filing bound to an action.
 * Purpose: a machine-filed placeholder is bookkeeping only; the operator's own
 * `file_log_entry` is the evidence an inspection samples, so verification
 * requires the agent-authored row (upgradeable through the same tool).
 */
export function agentLoggedWorkOrderIdsFor(
  state: FarmState,
  action?: string,
): readonly string[] {
  return (state.extendedSystems?.operationsLog ?? [])
    .filter(
      (entry) =>
        entry.workOrderId !== undefined &&
        entry.filedByAgent === true &&
        (action === undefined || entry.action === action),
    )
    .map((entry) => entry.workOrderId)
    .filter((id): id is string => id !== undefined);
}

/** Result of a filed log entry. */
export type FileLogResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly entry: OperationsLogEntryState };
    }
  | { readonly ok: false; readonly code: string };

/** Files one agent-authored operations-log entry. */
export function fileOperationsLog(
  state: FarmState,
  input: FileLogInput,
): FileLogResult {
  const action = input.action?.trim() ?? '';
  if (action.length === 0 || action.length > 64) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const clock = state.clock;
  const log = state.extendedSystems?.operationsLog ?? [];
  const workOrderId = input.workOrderId?.trim() ?? '';
  let machineFiledWorkOrderId: string | undefined;
  let boundActor = input.actor?.trim() ?? '';
  if (boundActor.length > 64) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (boundActor.length === 0) boundActor = 'owner';
  if (workOrderId.length > 0) {
    const order = state.workOrders.find(
      (candidate) => candidate.id === workOrderId,
    );
    if (order === undefined) return { ok: false, code: 'UNKNOWN_WORK_ORDER' };
    if (order.operation !== action) {
      return { ok: false, code: 'WORK_ORDER_ACTION_MISMATCH' };
    }
    if (order.status !== 'complete') {
      return { ok: false, code: 'NO_WORK_EVIDENCE' };
    }
    if (
      input.targetId !== undefined &&
      order.fieldId.length > 0 &&
      input.targetId !== order.fieldId
    ) {
      return { ok: false, code: 'VALIDATION_ERROR' };
    }
    const orderActor = order.operatorId ?? 'owner';
    // A bound order's operator is the evidence-backed actor: a caller label
    // may agree with it, never override it.
    boundActor = orderActor;
    const existing = log.find(
      (candidate) => candidate.workOrderId === workOrderId,
    );
    if (existing !== undefined) {
      // A completed work order is auto-logged machine-side; the operator may
      // upgrade that placeholder into their own filing. A second operator
      // filing for the same order is still refused.
      if (existing.filedByAgent) {
        return { ok: false, code: 'ALREADY_FILED' };
      }
      machineFiledWorkOrderId = workOrderId;
    }
  }
  const taken = new Set(log.map((existing) => existing.id));
  let suffix = log.length + 1;
  let entryId = `LOG-${clock.yearIndex}-${clock.day}-${suffix}`;
  while (taken.has(entryId)) {
    suffix += 1;
    entryId = `LOG-${clock.yearIndex}-${clock.day}-${suffix}`;
  }
  const entry: OperationsLogEntryState = {
    id: entryId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    actor: boundActor,
    action,
    ...(input.targetId === undefined ? {} : { targetId: input.targetId }),
    ...(input.note === undefined ? {} : { note: input.note.slice(0, 200) }),
    ...(workOrderId.length === 0 ? {} : { workOrderId }),
    filedByAgent: true,
  };
  const base =
    machineFiledWorkOrderId === undefined
      ? state
      : {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            operationsLog: log.filter(
              (existing) => existing.workOrderId !== machineFiledWorkOrderId,
            ),
          },
        };
  return {
    ok: true,
    state: appendOperationsLogEntry(base, entry),
    data: { entry },
  };
}

/** A completed work order with no matching operator record. */
export interface DueRecord {
  readonly workOrderId: string;
  readonly action: string;
  readonly targetId?: string;
}

/** All completed field work without a matching operator record. */
function allDueRecords(state: FarmState): readonly DueRecord[] {
  const log = state.extendedSystems?.operationsLog ?? [];
  const due: DueRecord[] = [];
  for (const order of state.workOrders) {
    if (
      order.status !== 'complete' ||
      !(RECORDABLE_OPERATIONS as readonly string[]).includes(order.operation)
    ) {
      continue;
    }
    // A bound entry for the order discharges the record; an unbound entry
    // with the same action on the same field is also a filed record of that
    // work. A mismatched action or field never closes it.
    const recorded = log.some(
      (entry) =>
        (entry.workOrderId === order.id && entry.action === order.operation) ||
        (entry.workOrderId === undefined &&
          entry.action === order.operation &&
          entry.targetId === order.fieldId),
    );
    if (!recorded) {
      due.push({
        workOrderId: order.id,
        action: order.operation,
        ...(order.fieldId === undefined ? {} : { targetId: order.fieldId }),
      });
    }
  }
  return due;
}

/** Completed field work that has not been entered in the logbook. */
export function recordsDue(
  state: FarmState,
  limit: number = MAX_DUE_RECORD_ALERTS,
): readonly DueRecord[] {
  const cap = Number.isFinite(limit)
    ? Math.max(0, Math.min(MAX_OPERATIONS_LOG_ENTRIES, Math.floor(limit)))
    : MAX_DUE_RECORD_ALERTS;
  return allDueRecords(state).slice(0, cap);
}

/** Bounded 0..100 share of recordable work that has a matching log entry. */
export function operationsLogCoverage(state: FarmState): number {
  const recordable = state.workOrders
    .filter(
      (order) =>
        order.status === 'complete' &&
        (RECORDABLE_OPERATIONS as readonly string[]).includes(order.operation),
    )
    .slice(-MAX_OPERATIONS_LOG_ENTRIES);
  if (recordable.length === 0) return 100;
  const retained = new Set(recordable.map((order) => order.id));
  const due = allDueRecords(state).filter((record) =>
    retained.has(record.workOrderId),
  ).length;
  return Math.max(
    0,
    Math.round(((recordable.length - due) / recordable.length) * 100),
  );
}

/** Agent-visible alerts for unrecorded work; empty when the log is complete. */
export function operationsLogAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: 'file_log_entry';
  readonly data: {
    readonly workOrderId: string;
    readonly action: string;
    readonly targetId?: string;
  };
}[] {
  return recordsDue(state).map((due) => ({
    id: `records:${due.workOrderId}`,
    kind: 'event' as const,
    message: `No log entry for completed ${due.action}${due.targetId === undefined ? '' : ` on ${due.targetId}`}`,
    severity: 'medium' as const,
    enablingTool: 'file_log_entry' as const,
    data: {
      workOrderId: due.workOrderId,
      action: due.action,
      ...(due.targetId === undefined ? {} : { targetId: due.targetId }),
    },
  }));
}
