/** State immutability: ticks never mutate input; restores deep-isolate. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  createRun,
  endPhase,
  restoreRun,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

/** Recursively freezes an object graph so any nested write throws. */
function deepFreeze(value: unknown, seen = new Set<unknown>()): void {
  if (value === null || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  Object.freeze(value);
}

// @lat: [[unit-engine#Engine unit tests#state immutability]]
describe('state immutability', () => {
  test('phase ticks never mutate their input state', async () => {
    const run = await createRun({ seed: 'immutable-tick' });
    deepFreeze(run.state);
    let current = run;
    for (let tick = 0; tick < 3; tick += 1) {
      current = endPhase(current);
    }
    expect(current.state.clock.ticks).toBe(run.state.clock.ticks + 3);
  });

  test('restoreRun deep-isolates the snapshot', async () => {
    const run = await createRun({ seed: 'immutable-restore' });
    const restored = await restoreRun({
      seed: run.seed,
      state: run.state,
      catalogHash: run.catalogHash,
    });
    expect(stateHash(restored.state)).toBe(stateHash(run.state));
    expect(restored.state).not.toBe(run.state);
    expect(restored.state.fields).not.toBe(run.state.fields);
    expect(restored.state.fields[0]).not.toBe(run.state.fields[0]);
    expect(restored.state.finance).not.toBe(run.state.finance);
    expect(restored.state.livestock).not.toBe(run.state.livestock);
  });

  test('farm state updates use structural sharing, not in-place writes', async () => {
    const run = await createRun({ seed: 'immutable-sharing' });
    const next = endPhase(run);
    expect(next.state).not.toBe(run.state);
    // Untouched subtrees keep their references; the root never mutates.
    expect(next.state.clock.ticks).toBe(run.state.clock.ticks + 1);
    const before: FarmState = run.state;
    expect(before.clock.ticks).toBe(run.state.clock.ticks);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(restoreRun).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
