/** No-op crop-year replay against a sampled in-code canary. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../src/farmbench/engine/facade.ts';
import {
  NOOP_GOLDEN_CANARY_HASHES,
  NOOP_GOLDEN_CATALOG_HASH,
  NOOP_GOLDEN_FINAL_CLOCK,
  NOOP_GOLDEN_INITIAL_STATE_HASH,
  NOOP_GOLDEN_SAMPLE_TICKS,
  NOOP_GOLDEN_SEED,
  NOOP_GOLDEN_TICKS,
} from './canary-hashes.ts';

// @lat: [[golden#Golden test suite#no-op crop-year replay]]
describe('no-op crop-year replay', () => {
  test('reproduces the sampled phase hashes over 24 ticks', async () => {
    const samplePositions = new Map(
      NOOP_GOLDEN_SAMPLE_TICKS.map((tick, position) => [tick, position]),
    );
    const run = await createRun({ seed: NOOP_GOLDEN_SEED });
    expect(run.catalogHash).toBe(NOOP_GOLDEN_CATALOG_HASH);
    expect(snapshot(run).stateHash).toBe(NOOP_GOLDEN_INITIAL_STATE_HASH);

    let current = run;
    const observed: { readonly tick: number; readonly hash: string }[] = [];
    for (let index = 0; index < NOOP_GOLDEN_TICKS; index += 1) {
      current = endPhase(current);
      const position = samplePositions.get(index);
      if (position !== undefined) {
        const expected = NOOP_GOLDEN_CANARY_HASHES[position];
        if (expected === undefined) {
          throw new TypeError(`Missing canary hash at position ${position}`);
        }
        const actual = snapshot(current).stateHash;
        expect(actual).toBe(expected);
        observed.push({ tick: index, hash: actual });
      }
    }

    expect(observed.length).toBe(NOOP_GOLDEN_SAMPLE_TICKS.length);
    expect(current.state.clock).toEqual(NOOP_GOLDEN_FINAL_CLOCK);
  }, 3_600_000);
});

expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
