/** Counter-based RNG. */
import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { expectTypeOf } from 'expect-type';
import type { RNGStream } from '../../../src/farmbench/core/rng.ts';
import {
  RNG_STREAMS,
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';

// @lat: [[unit-core#Core unit tests#counter-based RNG]]
describe('counter-based RNG', () => {
  test('is stable for the same coordinates and bounded in [0, 1)', () => {
    const first = uniform('seed-1', 'weather', 12, 'morning', 0);
    expect(uniform('seed-1', 'weather', 12, 'morning', 0)).toBe(first);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(1);
  });

  test('isolates streams and coordinates', () => {
    const value = uniform('seed-1', 'weather', 12, 'morning', 0);
    expect(uniform('seed-1', 'events', 12, 'morning', 0)).not.toBe(value);
    expect(uniform('seed-1', 'weather', 12, 'morning', 1)).not.toBe(value);
  });

  test('phase coordinates distinguish years and stable entities', () => {
    const keys = [
      rngPhaseCoordinate(0, 'morning', 'crop', 'corn'),
      rngPhaseCoordinate(0, 'morning', 'crop', 'oats'),
      rngPhaseCoordinate(1, 'morning', 'crop', 'corn'),
      rngPhaseCoordinate(0, 'afternoon', 'crop', 'corn'),
      rngPhaseCoordinate(0, 'morning', 'machine', 'M-001'),
      rngPhaseCoordinate(0, 'morning', 'machine', 'M-010'),
      rngPhaseCoordinate(0, 'morning', 'event', 'drought'),
      rngPhaseCoordinate(0, 'morning', 'event', 'frost'),
    ] as const;
    expect(new Set(keys).size).toBe(keys.length);
    expect(rngPhaseCoordinate(0, 'morning', 'crop', 'corn')).toBe(keys[0]);
  });

  test('rejects invalid coordinates', () => {
    expect(() => uniform('seed', 'weather', -1, 'morning', 0)).toThrow(
      RangeError,
    );
    expect(() => uniform('seed', 'weather', 1, 'morning', Number.NaN)).toThrow(
      RangeError,
    );
  });

  test('rngPhaseCoordinate rejects invalid year indices', () => {
    expect(() => rngPhaseCoordinate(-1, 'morning', 'crop', 'corn')).toThrow(
      'year index must be a non-negative safe integer',
    );
    expect(() =>
      rngPhaseCoordinate(
        Number.MAX_SAFE_INTEGER + 1,
        'morning',
        'crop',
        'corn',
      ),
    ).toThrow('year index must be a non-negative safe integer');
  });

  test('rngPhaseCoordinate rejects empty identity parts', () => {
    expect(() => rngPhaseCoordinate(1, '', 'crop', 'corn')).toThrow(
      'RNG phase identity parts must not be empty',
    );
    expect(() => rngPhaseCoordinate(1, 'morning', '', 'corn')).toThrow(
      'RNG phase identity parts must not be empty',
    );
    expect(() => rngPhaseCoordinate(1, 'morning', 'crop', '')).toThrow(
      'RNG phase identity parts must not be empty',
    );
  });

  test('uniform rejects empty seed, stream, and phase', () => {
    expect(() => uniform('', 'weather', 1, 'morning', 0)).toThrow(
      'seed must not be empty',
    );
    expect(() =>
      uniform('rng-boundary-1', '' as RNGStream, 1, 'morning', 0),
    ).toThrow('stream must not be empty');
    expect(() => uniform('rng-boundary-1', 'weather', 1, '', 0)).toThrow(
      'phase must not be empty',
    );
  });

  test('produces the same counter draw in a fresh runtime process', () => {
    const expected = uniform('cross-process-seed', 'weather', 25, 'night', 9);
    const child = spawnSync(
      process.execPath,
      [
        '-e',
        "import { uniform } from './src/farmbench/core/rng.ts'; console.log(uniform('cross-process-seed', 'weather', 25, 'night', 9));",
      ],
      { encoding: 'utf8' },
    );
    expect(child.status).toBe(0);
    expect(child.stdout.trim()).toBe(String(expected));
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(RNG_STREAMS).not.toBeAny();
expectTypeOf(RNG_STREAMS[0]).toEqualTypeOf<'weather'>();
expectTypeOf<RNGStream>().toEqualTypeOf<(typeof RNG_STREAMS)[number]>();
expectTypeOf(rngPhaseCoordinate).not.toBeAny();
expectTypeOf(rngPhaseCoordinate).returns.toBeString();
expectTypeOf(uniform).not.toBeAny();
expectTypeOf(uniform).parameter(1).toEqualTypeOf<RNGStream>();
expectTypeOf(uniform).returns.toBeNumber();
expectTypeOf(uniform('seed-1', 'weather', 12, 'morning', 0)).toBeNumber();
