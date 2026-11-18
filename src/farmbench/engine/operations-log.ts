/**
 * Daily operations logbook and audit-readiness records.
 *
 * Entries are additive and bounded: a run with no entries keeps its existing
 * state and hashes. The log records what an operator actually filed, so an
 * inspection can sample the agent's own evidence rather than a background flag.
 */
import type { SimClock } from './clock.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[compliance-trade#Records and logbooks]]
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

/** One bounded daily operations-log entry. */
export interface OperationsLogEntryState {
  readonly id: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
  readonly actor: string;
  readonly action: string;
  readonly targetId?: string;
  readonly note?: string;
  readonly filedByAgent: boolean;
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
    actor: input.actor?.trim() || 'owner',
    action,
    ...(input.targetId === undefined ? {} : { targetId: input.targetId }),
    ...(input.note === undefined ? {} : { note: input.note.slice(0, 200) }),
    filedByAgent: true,
  };
  return {
    ok: true,
    state: appendOperationsLogEntry(state, entry),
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
    const recorded = log.some(
      (entry) =>
        entry.action === order.operation && entry.targetId === order.fieldId,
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
export function recordsDue(state: FarmState): readonly DueRecord[] {
  return allDueRecords(state).slice(0, MAX_DUE_RECORD_ALERTS);
}

/** Bounded 0..100 share of recordable work that has a matching log entry. */
export function operationsLogCoverage(state: FarmState): number {
  const recordable = state.workOrders.filter(
    (order) =>
      order.status === 'complete' &&
      (RECORDABLE_OPERATIONS as readonly string[]).includes(order.operation),
  );
  if (recordable.length === 0) return 100;
  const due = allDueRecords(state).length;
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
}[] {
  return recordsDue(state).map((due) => ({
    id: `records:${due.workOrderId}`,
    kind: 'event' as const,
    message: `No log entry for completed ${due.action}${due.targetId === undefined ? '' : ` on ${due.targetId}`}`,
    severity: 'medium' as const,
  }));
}
