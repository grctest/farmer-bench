import { describe, expect, test } from 'bun:test';
import type { Phase } from '../../src/farmbench/engine/clock.ts';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../src/farmbench/engine/facade.ts';

interface NoopGolden {
  schemaVersion: number;
  seed: string;
  catalogHash: string;
  initialStateHash: string;
  finalClock: {
    yearIndex: number;
    day: number;
    phase: Phase;
    ticks: number;
  };
  hashes: string[];
}

const golden = (await Bun.file(
  new URL('./noop-run.json', import.meta.url),
).json()) as NoopGolden;

describe('no-op crop-year replay', () => {
  test('reproduces all 1,460 phase hashes', async () => {
    const run = await createRun({ seed: golden.seed });
    expect(run.catalogHash).toBe(golden.catalogHash);
    expect(snapshot(run).stateHash).toBe(golden.initialStateHash);

    let current = run;
    const hashes: string[] = [];
    for (let index = 0; index < 1_460; index += 1) {
      current = endPhase(current);
      hashes.push(snapshot(current).stateHash);
    }

    expect(hashes).toEqual(golden.hashes);
    expect(current.state.clock).toEqual(golden.finalClock);
    expect(current.state.clock).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: 1_460,
    });
  });
});
