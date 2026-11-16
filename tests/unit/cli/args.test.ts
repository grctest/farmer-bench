/** Spec-table CLI parser: one loop, per-flag values, preserved messages. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  enumFlag,
  intFlag,
  parseCliOptions,
  stringFlag,
} from '../../../src/farmbench/cli/args.ts';

const RUN_SPECS = [
  stringFlag(
    '--seed',
    'seed',
    128,
    '--seed requires a value of at most 128 characters.',
  ),
  enumFlag(
    '--driver',
    'driver',
    ['noop_loop', 'scripted_farm_year'],
    '--driver must be either "noop_loop" or "scripted_farm_year".',
  ),
  intFlag('--years', 'years', 1, 100),
];

// @lat: [[unit-cli#CLI unit tests#cli args]]
describe('cli args', () => {
  test('parses known flags and defaults to an empty map', () => {
    expect(parseCliOptions([], 'run', RUN_SPECS)).toEqual({});
    expect(
      parseCliOptions(
        ['--seed', 's1', '--driver', 'noop_loop', '--years', '2'],
        'run',
        RUN_SPECS,
      ),
    ).toEqual({ seed: 's1', driver: 'noop_loop', years: 2 });
  });

  test('rejects unknown flags with the command label', () => {
    expect(() => parseCliOptions(['--nope', '1'], 'run', RUN_SPECS)).toThrow(
      'Unknown run option: --nope',
    );
  });

  test('rejects missing values', () => {
    expect(() => parseCliOptions(['--seed'], 'run', RUN_SPECS)).toThrow(
      '--seed requires a value.',
    );
    expect(() =>
      parseCliOptions(['--seed', '--years'], 'run', RUN_SPECS),
    ).toThrow('--seed requires a value.');
  });

  test('rejects overlong seeds and bad enums with historical messages', () => {
    expect(() =>
      parseCliOptions(['--seed', 'x'.repeat(129)], 'run', RUN_SPECS),
    ).toThrow('--seed requires a value of at most 128 characters.');
    expect(() =>
      parseCliOptions(['--driver', 'survivalist'], 'run', RUN_SPECS),
    ).toThrow('must be either "noop_loop" or "scripted_farm_year".');
  });

  test('a numeric value never leaks into another flag (years fall-through)', () => {
    expect(() =>
      parseCliOptions(['--seed', '2'], 'run', RUN_SPECS),
    ).not.toThrow();
    const parsed = parseCliOptions(['--seed', '2'], 'run', RUN_SPECS);
    expect(parsed).toEqual({ seed: '2' });
    expect(parsed['years']).toBeUndefined();
    expect(() => parseCliOptions(['--years', '0'], 'run', RUN_SPECS)).toThrow(
      'positive safe integer',
    );
    expect(() => parseCliOptions(['--years', '101'], 'run', RUN_SPECS)).toThrow(
      '--years must be at most 100.',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(enumFlag).not.toBeAny();
expectTypeOf(intFlag).not.toBeAny();
expectTypeOf(parseCliOptions).not.toBeAny();
expectTypeOf(stringFlag).not.toBeAny();
