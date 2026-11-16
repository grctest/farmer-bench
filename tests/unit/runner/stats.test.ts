/** Task 05 — single statistics module: the median rule is defined once.
 *
 * Odd counts take the middle; even counts take the rounded mean of the two
 * middle values (integer cents). Every ranking surface must agree on this
 * rule — driver bands, leaderboards, and pilot medians previously disagreed
 * on even counts.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { medianTerminalNavCents as resultsMedian } from '../../../src/farmbench/runner/results.ts';
import {
  median,
  medianTerminalNavCents,
} from '../../../src/farmbench/runner/stats.ts';

// @lat: [[unit-runner#Runner unit tests#single median implementation]]
describe('single median implementation', () => {
  test('odd counts take the middle', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([9])).toBe(9);
  });

  test('even counts take the rounded mean of the two middles', () => {
    expect(median([1, 2, 3, 4])).toBe(3);
    expect(median([10, 20])).toBe(15);
    expect(median([1, 2])).toBe(2);
  });

  test('empty input throws', () => {
    expect(() => median([])).toThrow(RangeError);
    expect(() => medianTerminalNavCents([])).toThrow(RangeError);
  });

  test('terminal-NAV median is the same rule', () => {
    expect(medianTerminalNavCents([1, 2, 3, 4])).toBe(median([1, 2, 3, 4]));
    expect(medianTerminalNavCents([3, 1, 2])).toBe(median([3, 1, 2]));
  });

  test('results.ts re-exports the single implementation', () => {
    expect(resultsMedian).toBe(medianTerminalNavCents);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(median).not.toBeAny();
expectTypeOf(medianTerminalNavCents).not.toBeAny();
expectTypeOf(resultsMedian).not.toBeAny();
