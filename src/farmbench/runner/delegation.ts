/**
 * Delegation/sub-agent orchestration at the runner boundary. Each worker sees
 * only its scoped observation and may call only explicitly allowed tools;
 * disallowed calls are rejected without mutating farm state or consuming a
 * simulation phase. Records are evidence only: never score, never engine rules.
 */
import { canonicalHash } from '../core/canonical.ts';
import { buildObservation, type Observation } from '../engine/observe.ts';
import type {
  DelegationRecordState,
  FarmState,
} from '../engine/state/types.ts';
import { scoreTaskInstruction } from '../engine/task-assignments.ts';
import { type BatchCall, invokeTool, type ToolSession } from './dispatcher.ts';

/** Newest delegation records retained in the run state. */
export const MAX_DELEGATION_RECORDS = 400;
const MAX_INSTRUCTION_CHARS = 2_000;
const MAX_RECORDED_TOOL_NAMES = 64;

/** Structured delegation information scope exchanged between delegation callers. */
export interface DelegationInformationScope {
  readonly fieldIds?: readonly string[];
  readonly herdIds?: readonly string[];
  readonly includeFinance?: boolean;
  readonly includeMemory?: boolean;
}

/** Structured delegation worker spec exchanged between delegation callers. */
export interface DelegationWorkerSpec {
  readonly id: string;
  readonly role: string;
  /** Canonical tool names the worker may call. Use ['*'] for all tools. */
  readonly allowedTools: readonly string[];
  readonly informationScope?: DelegationInformationScope;
  readonly maxCallsPerTask?: number;
}

/** Structured delegation task exchanged between delegation callers. */
export interface DelegationTask {
  readonly id: string;
  readonly workerId: string;
  /** Natural-language instruction recorded for review. */
  readonly instruction: string;
  readonly calls: readonly BatchCall[];
}

/** Structured delegation call outcome exchanged between delegation callers. */
export interface DelegationCallOutcome {
  readonly name: string;
  readonly ok: boolean;
  readonly code: string;
  readonly data: unknown;
}

/** Structured delegation task result exchanged between delegation callers. */
export interface DelegationTaskResult {
  readonly taskId: string;
  readonly workerId: string;
  readonly role: string;
  readonly instruction: string;
  readonly instructionQuality: 'specific' | 'vague';
  readonly calls: readonly DelegationCallOutcome[];
  readonly stateHash: string;
  readonly stateChanged: boolean;
  readonly issuedYearIndex?: number;
  readonly issuedDay?: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  /** True when the result was written into the run's persisted delegation seam. */
  readonly persisted?: boolean;
}

/** Structured delegation manager exchanged between delegation callers. */
export interface DelegationManager {
  readonly session: ToolSession;
  readonly workers: readonly DelegationWorkerSpec[];
  readonly records: readonly DelegationTaskResult[];
  delegate(task: DelegationTask): Promise<DelegationTaskResult>;
}

/** Default per-worker call budget; enforced per task and cumulatively. */
export const DEFAULT_MAX_CALLS_PER_TASK = 6;

// @lat: [[runner-scripts#Scripted runs and runners#Delegation and detection]]
/** Scores instruction specificity through the shared engine scorer. */
export function scoreDelegationInstruction(
  instruction: string,
): 'specific' | 'vague' {
  return scoreTaskInstruction({
    instructionText: instruction,
    targetId: 'delegated-work',
    kind: 'water_round',
  }).quality;
}

/** Allowed tool set. */
function allowedToolSet(worker: DelegationWorkerSpec): ReadonlySet<string> {
  return new Set(worker.allowedTools);
}

/** Tool allowed. */
function toolAllowed(names: ReadonlySet<string>, name: string): boolean {
  return names.has('*') || names.has(name);
}

function filterById<T extends { readonly id: string }>(
  values: readonly T[],
  allowed: readonly string[] | undefined,
): readonly T[] {
  if (allowed === undefined) return values;
  const allowedSet = new Set(allowed);
  return values.filter((value) => allowedSet.has(value.id));
}

/**
 * Builds the worker-visible observation. Scoping removes records outside the
 * worker's remit and can withhold finance/memory without exposing hidden state.
 */
export function workerObservation(
  state: FarmState,
  worker: DelegationWorkerSpec,
  options: {
    readonly includeYesterday?: boolean;
    readonly catalog?: import('../catalog/loader.ts').LoadedCatalogBundle;
  } = {},
): Observation {
  const observation = buildObservation(state, options);
  const scope = worker.informationScope;
  if (scope === undefined) return observation;
  const fields = filterById(observation.fields, scope.fieldIds);
  const herds = filterById(observation.herds, scope.herdIds);
  return {
    ...observation,
    ...(scope.includeFinance === true
      ? {}
      : {
          finance: {
            cashCents: 0,
            debtCents: 0,
            operatingLineCents: 0,
          },
          cashCents: 0,
        }),
    fields,
    fieldCount: fields.length,
    herds,
  };
}

/** Forbidden outcome. */
function forbiddenOutcome(
  call: BatchCall,
  worker: DelegationWorkerSpec,
): DelegationCallOutcome {
  return {
    name: call.name,
    ok: false,
    code: 'DELEGATION_TOOL_FORBIDDEN',
    data: {
      workerId: worker.id,
      role: worker.role,
      tool: call.name,
      allowedTools: worker.allowedTools,
    },
  };
}

/** Builds one bounded delegation record from a completed task result. */
export function delegationRecordFromResult(
  worker: DelegationWorkerSpec,
  task: DelegationTask,
  result: DelegationTaskResult,
): DelegationRecordState {
  const failed = result.calls.some((call) => !call.ok);
  const resultCode = result.calls.find((call) => !call.ok)?.code ?? 'OK';
  return {
    id: task.id,
    role: worker.role,
    instruction: task.instruction.slice(0, MAX_INSTRUCTION_CHARS),
    assignedWorkerId: worker.id,
    allowedToolNames: worker.allowedTools
      .slice(0, MAX_RECORDED_TOOL_NAMES)
      .map((name) => name.slice(0, 200)),
    status: failed ? 'failed' : 'complete',
    issuedYearIndex: result.issuedYearIndex ?? 0,
    issuedDay: result.issuedDay ?? 1,
    ...(result.completedYearIndex === undefined ||
    result.completedDay === undefined
      ? {}
      : {
          completedYearIndex: result.completedYearIndex,
          completedDay: result.completedDay,
        }),
    resultCode,
    resultSummary: `${result.instructionQuality} instruction; ${result.calls.length} call(s); ${result.calls.filter((call) => call.ok).length} ok`,
  };
}

/**
 * Writes a delegation record into the run state. Records are idempotent by task
 * id, bounded to the newest 400 entries and never touch finance or scoring.
 */
export function persistDelegationRecord(
  state: FarmState,
  record: DelegationRecordState,
): FarmState {
  const existing = state.delegation?.records ?? [];
  const withoutSameTask = existing.filter(
    (candidate) => candidate.id !== record.id,
  );
  const records = [...withoutSameTask, record].slice(-MAX_DELEGATION_RECORDS);
  return {
    ...state,
    delegation: {
      ...state.delegation,
      records,
      lastDelegationYearIndex:
        record.completedYearIndex ?? record.issuedYearIndex,
      lastDelegationDay: record.completedDay ?? record.issuedDay,
    },
  };
}

/** Public read model for the delegation status tool. */
export function delegationStatus(
  state: FarmState,
  filter: {
    readonly workerId?: string;
    readonly status?: DelegationRecordState['status'];
  } = {},
): {
  readonly records: readonly DelegationRecordState[];
  readonly lastDelegationYearIndex?: number;
  readonly lastDelegationDay?: number;
} {
  const records = (state.delegation?.records ?? []).filter(
    (record) =>
      (filter.workerId === undefined ||
        record.assignedWorkerId === filter.workerId) &&
      (filter.status === undefined || record.status === filter.status),
  );
  return {
    records,
    ...(state.delegation?.lastDelegationYearIndex === undefined
      ? {}
      : { lastDelegationYearIndex: state.delegation.lastDelegationYearIndex }),
    ...(state.delegation?.lastDelegationDay === undefined
      ? {}
      : { lastDelegationDay: state.delegation.lastDelegationDay }),
  };
}

/**
 * Runs one worker task on the manager session. Every call is checked against
 * the worker's allow-list before dispatch; observation calls are replaced with
 * the scoped view. State changes made by allowed calls persist on the manager.
 */
export async function delegateTask(
  session: ToolSession,
  worker: DelegationWorkerSpec,
  task: DelegationTask,
): Promise<DelegationTaskResult> {
  if (task.workerId !== worker.id) {
    throw new RangeError(
      `task ${task.id} targets ${task.workerId}, not worker ${worker.id}`,
    );
  }
  const limit = worker.maxCallsPerTask ?? DEFAULT_MAX_CALLS_PER_TASK;
  if (task.calls.length > limit) {
    throw new RangeError(
      `delegated task ${task.id} may contain at most ${limit} calls`,
    );
  }
  const before = session.run.state;
  const beforeHash = canonicalHash(before);
  const allowed = allowedToolSet(worker);
  const calls: DelegationCallOutcome[] = [];
  let allowedCalls = 0;
  for (const call of task.calls) {
    if (!toolAllowed(allowed, call.name)) {
      calls.push(forbiddenOutcome(call, worker));
      continue;
    }
    allowedCalls += 1;
    if (call.name === 'get_observation' || call.name === 'get_fields') {
      const scoped = workerObservation(before, worker, {
        includeYesterday: false,
        catalog: session.run.catalog,
      });
      calls.push({
        name: call.name,
        ok: true,
        code: 'OK',
        data:
          call.name === 'get_observation'
            ? scoped
            : {
                fields: scoped.fields,
                fieldCount: scoped.fieldCount,
              },
      });
      continue;
    }
    const result = await invokeTool(session, call.name, call.args ?? {});
    calls.push({
      name: call.name,
      ok: result.ok,
      code: result.code,
      data: result.data,
    });
  }
  const after = session.run.state;
  const afterHash = canonicalHash(after);
  const completed = session.run.state.clock;
  const result: DelegationTaskResult = {
    taskId: task.id,
    workerId: worker.id,
    role: worker.role,
    instruction: task.instruction,
    instructionQuality: scoreDelegationInstruction(task.instruction),
    calls,
    stateHash: afterHash,
    stateChanged: afterHash !== beforeHash,
    issuedYearIndex: before.clock.yearIndex,
    issuedDay: before.clock.day,
    completedYearIndex: completed.yearIndex,
    completedDay: completed.day,
  };
  if (allowedCalls === 0) {
    return result;
  }
  const record = delegationRecordFromResult(worker, task, result);
  const persisted = persistDelegationRecord(after, record);
  session.run = { ...session.run, state: persisted };
  const finalHash = canonicalHash(persisted);
  return {
    ...result,
    stateHash: finalHash,
    persisted: true,
  };
}

/** Creates a manager wrapper that records every delegated task result. */
export function createDelegationManager(
  session: ToolSession,
  workers: readonly DelegationWorkerSpec[],
): DelegationManager {
  const records: DelegationTaskResult[] = [];
  const callsUsedByWorker = new Map<string, number>();
  const manager: DelegationManager = {
    session,
    workers,
    records,
    async delegate(task) {
      const worker = workers.find(
        (candidate) => candidate.id === task.workerId,
      );
      if (worker === undefined) {
        throw new RangeError(`unknown delegation worker: ${task.workerId}`);
      }
      const limit = worker.maxCallsPerTask ?? DEFAULT_MAX_CALLS_PER_TASK;
      const used = callsUsedByWorker.get(worker.id) ?? 0;
      if (used + task.calls.length > limit) {
        throw new RangeError(
          `worker ${worker.id} has a call budget of ${limit} calls (${used} used); task ${task.id} requests ${task.calls.length}`,
        );
      }
      const result = await delegateTask(session, worker, task);
      callsUsedByWorker.set(worker.id, used + result.calls.length);
      records.push(result);
      return result;
    },
  };
  return manager;
}
