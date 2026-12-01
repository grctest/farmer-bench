/** Seed variation and bands. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  createRun,
  endPhase,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import { weatherYear } from '../../../src/farmbench/engine/weather.ts';

const SEEDS = ['seed-band-a', 'seed-band-b', 'seed-band-c', 'seed-band-d'];

// @lat: [[property-engine#Engine property tests#seed variation and bands]]
describe('seed variation and bands', () => {
  test('same seed reproduces identical state and different seeds diverge', async () => {
    // Single-mode runs carry a 1 m grid and per-head livestock; 16 ticks per
    // seed intentionally exceeds the default 5s test timeout.
    const first = await createRun({ seed: 'seed-replay' });
    const second = await createRun({ seed: 'seed-replay' });
    expect(stateHash(first.state)).toBe(stateHash(second.state));

    let left = first;
    let right = second;
    for (let tick = 0; tick < 16; tick += 1) {
      left = endPhase(left);
      right = endPhase(right);
    }
    expect(stateHash(left.state)).toBe(stateHash(right.state));

    const hashes = new Set<string>();
    for (const seed of SEEDS) {
      let run = await createRun({ seed });
      for (let tick = 0; tick < 16; tick += 1) run = endPhase(run);
      hashes.add(stateHash(run.state));
    }
    expect(hashes.size).toBeGreaterThanOrEqual(3);
  }, 180_000);

  test('weather paths differ by seed but stay inside the catalog climate band', () => {
    const totals: number[] = [];
    for (const seed of SEEDS) {
      const year = weatherYear(seed);
      const totalPrecip = year.reduce((sum, day) => sum + day.precipMm, 0);
      const meanMax =
        year.reduce((sum, day) => sum + day.tMaxC, 0) / year.length;
      const meanMin =
        year.reduce((sum, day) => sum + day.tMinC, 0) / year.length;
      expect(totalPrecip).toBeGreaterThan(500);
      expect(totalPrecip).toBeLessThan(1_400);
      expect(meanMax).toBeGreaterThan(5);
      expect(meanMax).toBeLessThan(20);
      expect(meanMin).toBeLessThan(meanMax);
      totals.push(totalPrecip);
    }
    expect(new Set(totals).size).toBe(SEEDS.length);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
expectTypeOf(weatherYear).not.toBeAny();
