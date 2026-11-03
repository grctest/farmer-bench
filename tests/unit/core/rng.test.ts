import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { uniform } from '../../../src/farmbench/core/rng.ts';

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

  test('rejects invalid coordinates', () => {
    expect(() => uniform('seed', 'weather', -1, 'morning', 0)).toThrow(
      RangeError,
    );
    expect(() => uniform('seed', 'weather', 1, 'morning', Number.NaN)).toThrow(
      RangeError,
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
