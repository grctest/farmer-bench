/** Command pipeline. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type CommandDefinition,
  executeCommand,
} from '../../../src/farmbench/engine/commands.ts';
import { stateHash } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

/** Make command. */
function makeCommand(order: string[]): CommandDefinition<number, string> {
  return {
    name: 'test_command',
    parse: (raw) => {
      order.push('parse');
      if (typeof raw !== 'number') {
        throw new TypeError('expected a number');
      }
      return raw;
    },
    authorise: (_state, input) => {
      order.push('authorise');
      if (input <= 0) {
        throw new TypeError('must be positive');
      }
    },
    resolve: (_state, input) => {
      order.push('resolve');
      return input + 1;
    },
    validate: (_state, input) => {
      order.push('validate');
      if (input > 100) {
        throw new TypeError('too large');
      }
    },
    plan: (_state, input) => {
      order.push('plan');
      return {
        effects: [
          {
            type: 'emit',
            code: 'TEST',
            message: `value ${input}`,
          },
        ],
        data: `value ${input}`,
      };
    },
  };
}

// @lat: [[unit-engine#Engine unit tests#command pipeline]]
describe('command pipeline', () => {
  test('runs every stage in order and applies effects', () => {
    const order: string[] = [];
    const state = buildStartingState(catalog);
    const execution = executeCommand(makeCommand(order), 4, state);
    expect(order).toEqual([
      'parse',
      'authorise',
      'resolve',
      'validate',
      'plan',
    ]);
    expect(execution.result).toEqual({
      ok: true,
      code: 'OK',
      data: 'value 5',
      dryRun: false,
    });
    expect(execution.state.notices).toHaveLength(1);
    expect(execution.log.command).toBe('test_command');
    expect(execution.log.effectCount).toBe(1);
    expect(execution.log.stateHashBefore).not.toBe(
      execution.log.stateHashAfter,
    );
  });

  test('dry-run plans effects without changing state', () => {
    const order: string[] = [];
    const state = buildStartingState(catalog);
    const before = stateHash(state);
    const execution = executeCommand(makeCommand(order), 4, state, {
      dryRun: true,
    });
    expect(execution.result.dryRun).toBe(true);
    expect(execution.state).toBe(state);
    expect(execution.state.notices).toHaveLength(0);
    expect(execution.log.stateHashBefore).toBe(before);
    expect(execution.log.stateHashAfter).toBe(before);
    expect(execution.log.effectCount).toBe(1);
  });

  test('stops at the failing stage and leaves state untouched', () => {
    const parseOrder: string[] = [];
    const state = buildStartingState(catalog);
    expect(() => executeCommand(makeCommand(parseOrder), 'bad', state)).toThrow(
      /expected a number/,
    );
    expect(parseOrder).toEqual(['parse']);

    const authoriseOrder: string[] = [];
    expect(() => executeCommand(makeCommand(authoriseOrder), 0, state)).toThrow(
      /positive/,
    );
    expect(authoriseOrder).toEqual(['parse', 'authorise']);

    const validateOrder: string[] = [];
    expect(() =>
      executeCommand(makeCommand(validateOrder), 150, state),
    ).toThrow(/too large/);
    expect(validateOrder).toEqual([
      'parse',
      'authorise',
      'resolve',
      'validate',
    ]);
    expect(state.notices).toHaveLength(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(executeCommand).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
