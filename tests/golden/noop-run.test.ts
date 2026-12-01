/** No-op crop-year replay. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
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
  hashFiles: string[];
}

const golden = (await Bun.file(
  new URL('./noop-run.json', import.meta.url),
).json()) as NoopGolden;

/** Is hash chunk. */
function isHashChunk(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((hash): hash is string => typeof hash === 'string')
  );
}

// @lat: [[golden#Golden test suite#no-op crop-year replay]]
describe('no-op crop-year replay', () => {
  test('reproduces all 1,460 phase hashes', async () => {
    const hashChunks = await Promise.all(
      golden.hashFiles.map(async (fileName) => {
        const chunk: unknown = await Bun.file(
          new URL(fileName, import.meta.url),
        ).json();
        if (!isHashChunk(chunk)) {
          throw new TypeError(`Invalid no-op hash shard: ${fileName}`);
        }
        return chunk;
      }),
    );
    const expectedHashes = hashChunks.flat();
    const run = await createRun({ seed: golden.seed });
    expect(run.catalogHash).toBe(golden.catalogHash);
    expect(snapshot(run).stateHash).toBe(golden.initialStateHash);

    let current = run;
    const hashes: string[] = [];
    for (let index = 0; index < 1_460; index += 1) {
      current = endPhase(current);
      hashes.push(snapshot(current).stateHash);
    }

    expect(hashes).toEqual(expectedHashes);
    expect(current.state.clock).toEqual(golden.finalClock);
    expect(current.state.clock).toEqual({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
      ticks: 1_460,
    });
  }, 3_600_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
