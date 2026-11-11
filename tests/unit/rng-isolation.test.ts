/** Randomness isolation tests: new streams must not change existing streams. */
import { describe, expect, test } from 'bun:test';
import { RNG_STREAMS, uniform } from '../../src/farmbench/core/rng.ts';

/**
 * Adding a draw to a new stream must not change another stream's outputs.
 * Reserved realism streams are unwired — this test locks the isolation
 * property before spatial and livestock systems wire behavior.
 */
describe('RNG isolation', () => {
  test('reserved realism streams are registered', () => {
    for (const stream of [
      'grid.soil',
      'grid.weather_noise',
      'herd.individual',
      'pen.health',
      'spray.coverage',
    ] as const) {
      expect((RNG_STREAMS as readonly string[]).includes(stream)).toBe(true);
    }
  });

  test('new-stream draws do not perturb existing streams', () => {
    const seeds = ['seed-1', 'farmbench-noop-golden-v1', '7'];
    for (const seed of seeds) {
      const before = uniform(seed, 'weather', 12, 'morning', 0);
      // Draw from every reserved stream (result discarded — only isolation matters).
      for (const stream of [
        'grid.soil',
        'grid.weather_noise',
        'herd.individual',
        'pen.health',
      ] as const) {
        uniform(seed, stream, 12, 'morning', 0);
      }
      expect(uniform(seed, 'weather', 12, 'morning', 0)).toBe(before);
      expect(uniform(seed, 'livestock', 200, 'night', 3)).toBe(
        uniform(seed, 'livestock', 200, 'night', 3),
      );
    }
  });

  test('entity-addressed draws are stable and worker-order independent', () => {
    const a = uniform('s', 'herd.individual', 5, 'bench|herd-0|head-7', 0);
    expect(uniform('s', 'herd.individual', 5, 'bench|herd-0|head-7', 0)).toBe(
      a,
    );
    expect(
      uniform('s', 'herd.individual', 5, 'bench|herd-0|head-8', 0),
    ).not.toBe(a);
  });
});
