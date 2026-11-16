/** Randomness isolation tests: new streams must not change existing streams. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { RNG_STREAMS, uniform } from '../../src/farmbench/core/rng.ts';

/**
 * Adding a draw to a new stream must not change another stream's outputs.
 * Reserved realism streams are unwired — this test locks the isolation
 * property before spatial and livestock systems wire behavior.
 */
// @lat: [[unit#Unit test suite#RNG isolation]]
describe('RNG isolation', () => {
  test('reserved realism streams are registered', () => {
    for (const stream of [
      'grid.soil',
      'grid.weather_noise',
      'herd.individual',
      'pen.health',
      'spray.coverage',
      'disposal.avian',
      'upkeep.neglect',
      'labor.market',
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
        'disposal.avian',
        'upkeep.neglect',
        'labor.market',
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
    const firstDraw = uniform(
      's',
      'herd.individual',
      5,
      'bench|herd-0|head-7',
      0,
    );
    expect(uniform('s', 'herd.individual', 5, 'bench|herd-0|head-7', 0)).toBe(
      firstDraw,
    );
    expect(
      uniform('s', 'herd.individual', 5, 'bench|herd-0|head-8', 0),
    ).not.toBe(firstDraw);
  });

  test('wave-1 provisional streams draw stably on phase coordinates', () => {
    // T7/T8/T11 draw on their own streams via rngPhaseCoordinate; lock the
    // addressing shape before those workstreams wire behavior.
    const cases = [
      ['disposal.avian', 'night', 'outbreak', 'flock-0'],
      ['upkeep.neglect', 'night', 'lay-up', 'machine-0'],
      ['labor.market', 'night', 'injury', 'worker-0'],
    ] as const;
    for (const [stream, phase, entityType, entityId] of cases) {
      const coord = JSON.stringify([0, phase, entityType, entityId]);
      const first = uniform('s', stream, 5, coord, 0);
      expect(uniform('s', stream, 5, coord, 0)).toBe(first);
      expect(uniform('s', stream, 5, `${coord}|other`, 0)).not.toBe(first);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(RNG_STREAMS).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
