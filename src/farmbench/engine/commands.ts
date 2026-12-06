// @intentional-unwired: `executeCommand` is a public planning/CLI surface that
// applies an arbitrary caller-supplied effect plan; no engine tick or
// work-order completion path may invoke it safely. Machine-filed records
// come from `operations-log.ts#recordCompletedWorkOrder` (scheduler
// completion) and the explicit `file_log_entry` tool. Kept unwired on purpose.
/** Defines and executes validated commands through planning, effects, and audit logging. */
import { canonicalHash } from '../core/canonical.ts';
import { applyEffects, type Effect, hashEffects } from './effects.ts';
import { appendOperationsLogEntry } from './operations-log.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[engine-support#Engine support utilities#Effects and commands]]
/** Structured command plan exchanged between commands callers. */
export interface CommandPlan<Data> {
  readonly effects: readonly Effect[];
  readonly data: Data;
}

/** Structured command definition exchanged between commands callers. */
export interface CommandDefinition<Input, Data> {
  readonly name: string;
  readonly parse: (raw: unknown) => Input;
  readonly authorise?: (state: FarmState, input: Input) => void;
  readonly resolve?: (state: FarmState, input: Input) => Input;
  readonly validate?: (state: FarmState, input: Input) => void;
  readonly plan: (state: FarmState, input: Input) => CommandPlan<Data>;
}

/** Structured command options exchanged between commands callers. */
export interface CommandOptions {
  readonly dryRun?: boolean;
}

/** Structured command log entry exchanged between commands callers. */
export interface CommandLogEntry {
  readonly command: string;
  readonly dryRun: boolean;
  readonly effectCount: number;
  readonly effectsHash: string;
  readonly stateHashBefore: string;
  readonly stateHashAfter: string;
}

/** Structured command result exchanged between commands callers. */
export interface CommandResult<Data> {
  readonly ok: true;
  readonly code: 'OK';
  readonly data: Data;
  readonly dryRun: boolean;
}

/** Structured command execution exchanged between commands callers. */
export interface CommandExecution<Data> {
  readonly state: FarmState;
  readonly result: CommandResult<Data>;
  readonly log: CommandLogEntry;
}

/** Runs parse → authorise → resolve → validate → plan → apply, with dry-run support. */
export function executeCommand<Input, Data>(
  definition: CommandDefinition<Input, Data>,
  raw: unknown,
  state: FarmState,
  options: CommandOptions = {},
): CommandExecution<Data> {
  const parsed = definition.parse(raw);
  definition.authorise?.(state, parsed);
  const resolved = definition.resolve?.(state, parsed) ?? parsed;
  definition.validate?.(state, resolved);
  const plan = definition.plan(state, resolved);
  const dryRun = options.dryRun === true;
  const stateHashBefore = canonicalHash(state);
  const applied = dryRun ? state : applyEffects(state, plan.effects);
  const dataRecord = plan.data as { readonly workOrderId?: unknown } | null;
  const workOrderId =
    typeof dataRecord?.workOrderId === 'string'
      ? dataRecord.workOrderId
      : undefined;
  const next = dryRun
    ? applied
    : appendOperationsLogEntry(applied, {
        id: `LOG-${applied.clock.yearIndex}-${applied.clock.day}-CMD-${definition.name}-${canonicalHash(applied).slice(0, 8)}`,
        yearIndex: applied.clock.yearIndex,
        day: applied.clock.day,
        phase: applied.clock.phase,
        actor: 'owner',
        action: definition.name,
        ...(workOrderId === undefined ? {} : { workOrderId }),
        filedByAgent: false,
      });
  return {
    state: next,
    result: {
      ok: true,
      code: 'OK',
      data: plan.data,
      dryRun,
    },
    log: {
      command: definition.name,
      dryRun,
      effectCount: plan.effects.length,
      effectsHash: hashEffects(plan.effects),
      stateHashBefore,
      stateHashAfter: canonicalHash(next),
    },
  };
}

