// @intentional-unwired: public CLI/command helper surface.
/** Defines and executes validated commands through planning, effects, and audit logging. */
import { canonicalHash } from '../core/canonical.ts';
import { applyEffects, type Effect, hashEffects } from './effects.ts';
import type { FarmState } from './state/types.ts';

export interface CommandPlan<Data> {
  readonly effects: readonly Effect[];
  readonly data: Data;
}

export interface CommandDefinition<Input, Data> {
  readonly name: string;
  readonly parse: (raw: unknown) => Input;
  readonly authorise?: (state: FarmState, input: Input) => void;
  readonly resolve?: (state: FarmState, input: Input) => Input;
  readonly validate?: (state: FarmState, input: Input) => void;
  readonly plan: (state: FarmState, input: Input) => CommandPlan<Data>;
}

export interface CommandOptions {
  readonly dryRun?: boolean;
}

export interface CommandLogEntry {
  readonly command: string;
  readonly dryRun: boolean;
  readonly effectCount: number;
  readonly effectsHash: string;
  readonly stateHashBefore: string;
  readonly stateHashAfter: string;
}

export interface CommandResult<Data> {
  readonly ok: true;
  readonly code: 'OK';
  readonly data: Data;
  readonly dryRun: boolean;
}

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
  const next = dryRun ? state : applyEffects(state, plan.effects);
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
