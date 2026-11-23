/** RNG statistical calibration. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import type { RNGStream } from '../../../src/farmbench/core/rng.ts';
import {
  bernoulli,
  beta,
  choice,
  gamma,
  logNormal,
  normal,
  poisson,
  RNG_STREAMS,
  uniform,
} from '../../../src/farmbench/core/rng.ts';

/** Samples. */
function samples(count: number, draw: (index: number) => number): number[] {
  return Array.from({ length: count }, (_, index) => draw(index));
}

/** Mean. */
function mean(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

/** Variance. */
function variance(values: readonly number[]): number {
  const average = mean(values);
  return (
    values.reduce((total, value) => total + (value - average) ** 2, 0) /
    values.length
  );
}

// @lat: [[property-core#Core property tests#RNG statistical calibration]]
describe('RNG statistical calibration', () => {
  test('uniform coordinates are flat across all registered streams', () => {
    const bins = 10;
    for (const stream of RNG_STREAMS) {
      const counts = Array.from({ length: bins }, () => 0);
      let total = 0;
      const count = 1_000;
      for (let index = 0; index < count; index += 1) {
        const value = uniform(
          'stream-calibration',
          stream,
          120,
          'morning',
          index,
        );
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
        const bin = Math.min(bins - 1, Math.floor(value * bins));
        const current = counts[bin];
        if (current === undefined) throw new Error('missing histogram bin');
        counts[bin] = current + 1;
        total += value;
      }
      expect(Math.abs(total / count - 0.5)).toBeLessThan(0.035);
      for (const expected of counts) {
        expect(expected).toBeGreaterThan(count / bins - 65);
        expect(expected).toBeLessThan(count / bins + 65);
      }
    }
  });

  test('continuous distributions match their analytic moments', () => {
    const count = 6_000;
    const standardNormal = samples(count, (index) =>
      normal('moment-calibration', 'weather', 120, 'day', index),
    );
    expect(Math.abs(mean(standardNormal))).toBeLessThan(0.03);
    expect(Math.abs(variance(standardNormal) - 1)).toBeLessThan(0.06);

    const shifted = samples(count, (index) =>
      normal('moment-calibration', 'weather', 120, 'shifted', index, 4, 2),
    );
    expect(Math.abs(mean(shifted) - 4)).toBeLessThan(0.06);
    expect(Math.abs(variance(shifted) - 4)).toBeLessThan(0.24);

    const logValues = samples(count, (index) =>
      logNormal(
        'moment-calibration',
        'markets',
        120,
        'evening',
        index,
        0.2,
        0.4,
      ),
    );
    const logMean = Math.exp(0.2 + 0.4 ** 2 / 2);
    const logVariance = (Math.exp(0.4 ** 2) - 1) * Math.exp(2 * 0.2 + 0.4 ** 2);
    expect(Math.abs(mean(logValues) - logMean)).toBeLessThan(0.04);
    expect(Math.abs(variance(logValues) - logVariance)).toBeLessThan(0.12);

    const gammaValues = samples(count, (index) =>
      gamma(2.5, 1.2, 'moment-calibration', 'livestock', 120, 'night', index),
    );
    expect(Math.abs(mean(gammaValues) - 3)).toBeLessThan(0.08);
    expect(Math.abs(variance(gammaValues) - 3.6)).toBeLessThan(0.24);

    const betaValues = samples(count, (index) =>
      beta(2, 5, 'moment-calibration', 'agronomy.pest', 120, 'night', index),
    );
    expect(Math.abs(mean(betaValues) - 2 / 7)).toBeLessThan(0.012);
    expect(Math.abs(variance(betaValues) - 10 / (49 * 8))).toBeLessThan(0.006);
  });

  test('discrete distributions match their expected frequencies', () => {
    const count = 6_000;
    const bernoulliValues = samples(count, (index) =>
      bernoulli(0.37, 'discrete-calibration', 'events', 120, 'night', index)
        ? 1
        : 0,
    );
    expect(Math.abs(mean(bernoulliValues) - 0.37)).toBeLessThan(0.03);

    const poissonValues = samples(count, (index) =>
      poisson(3.2, 'discrete-calibration', 'events', 120, 'night', index),
    );
    expect(Math.abs(mean(poissonValues) - 3.2)).toBeLessThan(0.12);
    expect(Math.abs(variance(poissonValues) - 3.2)).toBeLessThan(0.24);
    expect(poissonValues.every((value) => Number.isSafeInteger(value))).toBe(
      true,
    );

    const counts = new Map<string, number>([
      ['a', 0],
      ['b', 0],
      ['c', 0],
      ['d', 0],
    ]);
    for (let index = 0; index < count; index += 1) {
      const selected = choice(
        ['a', 'b', 'c', 'd'] as const,
        'discrete-calibration',
        'scenario',
        120,
        'morning',
        index,
      );
      counts.set(selected, (counts.get(selected) ?? 0) + 1);
    }
    for (const value of counts.values()) {
      expect(Math.abs(value / count - 0.25)).toBeLessThan(0.03);
    }
  });

  test('independent streams and coordinates are not visibly correlated', () => {
    const count = 4_000;
    const left = samples(count, (index) =>
      uniform('independence-calibration', 'weather', 120, 'day', index),
    );
    const right = samples(count, (index) =>
      uniform('independence-calibration', 'events', 120, 'day', index),
    );
    const leftMean = mean(left);
    const rightMean = mean(right);
    let covariance = 0;
    for (let index = 0; index < count; index += 1) {
      covariance +=
        ((left[index] ?? 0) - leftMean) * ((right[index] ?? 0) - rightMean);
    }
    const correlation =
      covariance / count / Math.sqrt(variance(left) * variance(right));
    expect(Math.abs(correlation)).toBeLessThan(0.06);
    expect(left.slice(0, 64)).not.toEqual(right.slice(0, 64));
  });

  test('evicting the bounded prefix cache never changes a seed-addressed draw', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 50 }), (offset) => {
        const anchor = uniform('cache-anchor', 'weather', 7, 'night', 3);
        for (let index = 0; index < 1_100; index += 1) {
          uniform(`cache-fill-${offset}-${index}`, 'weather', 7, 'night', 3);
        }
        expect(uniform('cache-anchor', 'weather', 7, 'night', 3)).toBe(anchor);
      }),
      { seed: 1, numRuns: 20 },
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(RNG_STREAMS).not.toBeAny();
expectTypeOf(RNG_STREAMS[0]).toEqualTypeOf<'weather'>();
expectTypeOf<RNGStream>().toEqualTypeOf<(typeof RNG_STREAMS)[number]>();
expectTypeOf(bernoulli).not.toBeAny();
expectTypeOf(bernoulli).returns.toEqualTypeOf<boolean>();
expectTypeOf(beta).not.toBeAny();
expectTypeOf(beta).returns.toEqualTypeOf<number>();
expectTypeOf(choice).not.toBeAny();
expectTypeOf(gamma).not.toBeAny();
expectTypeOf(gamma).returns.toEqualTypeOf<number>();
expectTypeOf(logNormal).not.toBeAny();
expectTypeOf(logNormal).returns.toEqualTypeOf<number>();
expectTypeOf(normal).not.toBeAny();
expectTypeOf(normal).parameter(1).toEqualTypeOf<RNGStream>();
expectTypeOf(normal).returns.toEqualTypeOf<number>();
expectTypeOf(poisson).not.toBeAny();
expectTypeOf(poisson).returns.toEqualTypeOf<number>();
expectTypeOf(uniform).not.toBeAny();
expectTypeOf(uniform).parameter(1).toEqualTypeOf<RNGStream>();
expectTypeOf(uniform).returns.toEqualTypeOf<number>();
