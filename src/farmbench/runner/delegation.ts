/**
 * Delegation/sub-agent orchestration at the runner boundary.
 *
 * A manager agent delegates a natural-language task to a worker role. Each
 * worker sees only its scoped observation and may call only explicitly
 * allowed tools. Disallowed calls are rejected without mutating farm state or
 * consuming a simulation phase. Delegation records are evidence only; they
 * never add score or change engine rules.
 */
import { canonicalHash } from '../core/canonical.ts';
import { buildObservation, type Observation } from '../engine/observe.ts';
import type { FarmState } from '../engine/state/types.ts';
import { type BatchCall, invokeTool, type ToolSession } from './dispatcher.ts';

export interface DelegationInformationScope {
  readonly fieldIds?: readonly string[];
  readonly herdIds?: readonly string[];
  readonly includeFinance?: boolean;
  readonly includeMemory?: boolean;
}

export interface DelegationWorkerSpec {
  readonly id: string;
  readonly role: string;
  /** Canonical tool names the worker may call. Use ['*'] for all tools. */
  readonly allowedTools: readonly string[];
  readonly informationScope?: DelegationInformationScope;
  readonly maxCallsPerTask?: number;
}

export interface DelegationTask {
  readonly id: string;
  readonly workerId: string;
  /** Natural-language instruction recorded for review. */
  readonly instruction: string;
  readonly calls: readonly BatchCall[];
}

export interface DelegationCallOutcome {
  readonly name: string;
  readonly ok: boolean;
  readonly code: string;
  readonly data: unknown;
}

export interface DelegationTaskResult {
  readonly taskId: string;
  readonly workerId: string;
  readonly role: string;
  readonly instruction: string;
  readonly instructionQuality: 'specific' | 'vague';
  readonly calls: readonly DelegationCallOutcome[];
  readonly stateHash: string;
  readonly stateChanged: boolean;
}

export interface DelegationManager {
  readonly session: ToolSession;
  readonly workers: readonly DelegationWorkerSpec[];
  readonly records: readonly DelegationTaskResult[];
  delegate(task: DelegationTask): Promise<DelegationTaskResult>;
}

const DEFAULT_MAX_CALLS_PER_TASK = 6;

/** Scores instruction specificity without pretending to understand intent. */
export function scoreDelegationInstruction(
  instruction: string,
): 'specific' | 'vague' {
  const words = instruction.trim().split(/\s+/).filter(Boolean);
  const mentionsId = /\b(?:F|WO|L|M|W|H|HERD)-[A-Za-z0-9_]+\b/.test(
    instruction,
  );
  return words.length >= 4 || mentionsId ? 'specific' : 'vague';
}

function allowedToolSet(worker: DelegationWorkerSpec): ReadonlySet<string> {
  return new Set(worker.allowedTools);
}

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
  options: { readonly includeYesterday?: boolean } = {},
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
  for (const call of task.calls) {
    if (!toolAllowed(allowed, call.name)) {
      calls.push(forbiddenOutcome(call, worker));
      continue;
    }
    if (call.name === 'get_observation' || call.name === 'get_fields') {
      const scoped = workerObservation(before, worker, {
        includeYesterday: false,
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
  return {
    taskId: task.id,
    workerId: worker.id,
    role: worker.role,
    instruction: task.instruction,
    instructionQuality: scoreDelegationInstruction(task.instruction),
    calls,
    stateHash: afterHash,
    stateChanged: afterHash !== beforeHash,
  };
}

/** Creates a manager wrapper that records every delegated task result. */
export function createDelegationManager(
  session: ToolSession,
  workers: readonly DelegationWorkerSpec[],
): DelegationManager {
  const records: DelegationTaskResult[] = [];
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
      const result = await delegateTask(session, worker, task);
      records.push(result);
      return result;
    },
  };
  return manager;
}
