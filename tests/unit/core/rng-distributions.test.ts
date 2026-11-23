/** Counter RNG distributions. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  bernoulli,
  beta,
  choice,
  gamma,
  logNormal,
  normal,
  poisson,
} from '../../../src/farmbench/core/rng.ts';

// @lat: [[unit-core#Core unit tests#counter RNG distributions]]
describe('counter RNG distributions', () => {
  test('matches pinned v2 distribution vectors', () => {
    expect(
      normal('rng-v2-vector', 'weather', 42, 'evening', 3, 1.5, 0.75),
    ).toBeCloseTo(1.3342063894737088, 14);
    expect(
      logNormal('rng-v2-vector', 'markets', 42, 'evening', 3, 0.2, 0.4),
    ).toBeCloseTo(0.7333138009390587, 14);
    expect(bernoulli(0.37, 'rng-v2-vector', 'events', 42, 'night', 5)).toBe(
      true,
    );
    expect(
      choice(
        ['corn', 'oats', 'wheat'],
        'rng-v2-vector',
        'scenario',
        42,
        'morning',
        2,
      ),
    ).toBe('corn');
    expect(poisson(3.2, 'rng-v2-vector', 'events', 42, 'night', 5)).toBe(3);
    expect(
      gamma(2.5, 1.2, 'rng-v2-vector', 'livestock', 42, 'night', 5),
    ).toBeCloseTo(3.5676411787881626, 14);
    expect(
      beta(2, 5, 'rng-v2-vector', 'agronomy.pest', 42, 'afternoon', 1),
    ).toBeCloseTo(0.5428149671844797, 14);
  });

  test('derives deterministic, parameter-validated samples from counters', () => {
    const normalValue = normal('seed', 'weather', 4, 'morning', 8, 3, 2);
    expect(normal('seed', 'weather', 4, 'morning', 8, 3, 2)).toBe(normalValue);
    expect(normal('seed', 'weather', 4, 'morning', 8, 3, 0)).toBe(3);
    expect(logNormal('seed', 'markets', 4, 'evening', 1)).toBeGreaterThan(0);
    expect(bernoulli(0, 'seed', 'events', 1, 'morning', 0)).toBe(false);
    expect(bernoulli(1, 'seed', 'events', 1, 'morning', 0)).toBe(true);
    expect(choice(['a', 'b'], 'seed', 'scenario', 1, 'morning', 0)).toMatch(
      /^[ab]$/,
    );
    expect(poisson(0, 'seed', 'events', 1, 'night', 0)).toBe(0);
    expect(Number.isInteger(poisson(3, 'seed', 'events', 1, 'night', 1))).toBe(
      true,
    );
    expect(gamma(2, 3, 'seed', 'livestock', 1, 'night', 2)).toBeGreaterThan(0);
    const betaValue = beta(2, 5, 'seed', 'agronomy.pest', 1, 'night', 3);
    expect(betaValue).toBeGreaterThanOrEqual(0);
    expect(betaValue).toBeLessThanOrEqual(1);
  });

  test('has expected aggregate behavior for normal and Poisson samples', () => {
    const normalSamples = Array.from({ length: 1_500 }, (_, index) =>
      normal('distribution-check', 'weather', 10, 'morning', index),
    );
    const normalMean =
      normalSamples.reduce((sum, value) => sum + value, 0) /
      normalSamples.length;
    expect(normalMean).toBeGreaterThan(-0.1);
    expect(normalMean).toBeLessThan(0.1);
    const normalVariance =
      normalSamples.reduce((sum, value) => sum + (value - normalMean) ** 2, 0) /
      normalSamples.length;
    expect(normalVariance).toBeGreaterThan(0.9);
    expect(normalVariance).toBeLessThan(1.1);

    const poissonSamples = Array.from({ length: 1_500 }, (_, index) =>
      poisson(3, 'distribution-check', 'events', 10, 'night', index),
    );
    const poissonMean =
      poissonSamples.reduce((sum, value) => sum + value, 0) /
      poissonSamples.length;
    expect(poissonMean).toBeGreaterThan(2.8);
    expect(poissonMean).toBeLessThan(3.2);

    const gammaSamples = Array.from({ length: 600 }, (_, index) =>
      gamma(2, 3, 'distribution-check', 'livestock', 10, 'night', index),
    );
    const gammaMean =
      gammaSamples.reduce((sum, value) => sum + value, 0) / gammaSamples.length;
    expect(gammaMean).toBeGreaterThan(5.5);
    expect(gammaMean).toBeLessThan(6.5);

    const betaSamples = Array.from({ length: 600 }, (_, index) =>
      beta(2, 5, 'distribution-check', 'agronomy.pest', 10, 'night', index),
    );
    const betaMean =
      betaSamples.reduce((sum, value) => sum + value, 0) / betaSamples.length;
    expect(betaMean).toBeGreaterThan(0.25);
    expect(betaMean).toBeLessThan(0.32);
  });

  test('rejects invalid distribution parameters and empty choice sets', () => {
    expect(() => normal('seed', 'weather', 1, 'morning', 0, 0, -1)).toThrow(
      RangeError,
    );
    expect(() => bernoulli(1.1, 'seed', 'events', 1, 'morning', 0)).toThrow(
      RangeError,
    );
    expect(() => choice([], 'seed', 'scenario', 1, 'morning', 0)).toThrow(
      RangeError,
    );
    expect(() => poisson(701, 'seed', 'events', 1, 'night', 0)).toThrow(
      RangeError,
    );
    expect(() => gamma(0, 1, 'seed', 'livestock', 1, 'night', 0)).toThrow(
      RangeError,
    );
    expect(() => beta(-1, 2, 'seed', 'events', 1, 'night', 0)).toThrow(
      RangeError,
    );
  });

  test('choice rejects sparse arrays with holes', () => {
    const sparse: string[] = [];
    sparse.length = 1;
    expect(() =>
      choice(sparse, 'rng-boundary-1', 'scenario', 1, 'morning', 0),
    ).toThrow('choice candidate array contains a hole');
  });

  test('gamma returns zero for zero scale and rejects non-positive shape', () => {
    expect(gamma(2, 0, 'rng-boundary-1', 'livestock', 1, 'night', 0)).toBe(0);
    expect(() =>
      gamma(0, 1, 'rng-boundary-1', 'livestock', 1, 'night', 0),
    ).toThrow('gamma shape must be positive and scale non-negative');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(bernoulli).not.toBeAny();
expectTypeOf(beta).not.toBeAny();
expectTypeOf(choice).not.toBeAny();
expectTypeOf(choice<string>).returns.toBeString();
expectTypeOf(gamma).not.toBeAny();
expectTypeOf(gamma).returns.toBeNumber();
expectTypeOf(logNormal).not.toBeAny();
expectTypeOf(normal).not.toBeAny();
expectTypeOf(poisson).not.toBeAny();
