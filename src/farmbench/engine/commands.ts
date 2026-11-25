// @intentional-unwired: `executeCommand` is a public planning/CLI surface that
// applies an arbitrary caller-supplied effect plan; no engine tick or
// work-order completion path may invoke it safely. Machine-filed records
// come from `operations-log.ts#recordCompletedWorkOrder` (scheduler
// completion) and the explicit `file_log_entry` tool. Kept unwired on purpose.
/** Defines and executes validated commands through planning, effects, and audit logging. */
import { canonicalHash } from '../core/canonical.ts';
import { requestConsultation } from './consultation.ts';
import { applyEffects, type Effect, hashEffects } from './effects.ts';
import { testForageLot } from './forage.ts';
import type {
  LetterActionDispatcher,
  LetterDispatchRequest,
} from './letters.ts';
import {
  appendOperationsLogEntry,
  fileOperationsLog,
} from './operations-log.ts';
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

/**
 * Builds a letter-routing dispatcher whose arguments come from the letter and
 * current state, never from the caller. Each published template resolves to a
 * real state mutation instead of an intent-only routing record.
 */
export function letterActionDispatcher(
  state: FarmState,
): LetterActionDispatcher {
  return (request: LetterDispatchRequest): FarmState => {
    const action = String(request.args['action'] ?? 'none');
    const lotId = String(request.args['lotId'] ?? '');
    if (action === 'test_forage') {
      const result = testForageLot(state, lotId, state.clock);
      return result.ok ? result.state : state;
    }
    if (action === 'consult_union_rep') {
      const result = requestConsultation(
        state,
        'union_rep',
        'labour',
        'Union notice requires representation at the grievance meeting',
        state.clock,
      );
      return result.ok ? result.state : state;
    }
    if (action === 'file_log_entry') {
      const filed = fileOperationsLog(state, {
        action: 'letter_filed',
        ...(lotId.length === 0 ? {} : { targetId: lotId }),
        note: `Filed letter ${String(request.args['letterId'] ?? '')}`,
      });
      return filed.ok ? filed.state : state;
    }
    if (action === 'schedule_delivery') {
      const lot = state.inventory.find((candidate) => candidate.id === lotId);
      const quantity =
        lot === undefined || lot.quantity <= 0 ? 1 : lot.quantity;
      return {
        ...state,
        scheduled: [
          ...state.scheduled,
          {
            id: `DEL-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
            dueDay: state.clock.day,
            dueYearIndex: state.clock.yearIndex,
            kind: 'delivery',
            amountCents: null,
            productId: 'elevator',
            quantity,
            unit: 'bu',
          },
        ],
      };
    }
    return state;
  };
}
