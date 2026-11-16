/** Dispatcher scripted driver. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { runDispatcherNoopYear } from '../../../src/farmbench/runner/dispatcher-scripted.ts';

// @lat: [[unit-runner#Runner unit tests#dispatcher scripted driver]]
describe('dispatcher scripted driver', () => {
  test('completes a no-op year', async () => {
    const result = await runDispatcherNoopYear('dispatcher-noop');
    expect(result.steps).toBe(1460);
    expect(result.finalHash).toBeTruthy();
  });

  test('matches direct-engine state after a no-op year', async () => {
    const seed = 'dispatcher-direct-parity';
    const dispatched = await runDispatcherNoopYear(seed);
    const run = await createRun({ seed });
    const session = createSession(run);
    for (let step = 0; step < 1460; step += 1) {
      session.run = endPhase(session.run, session.systems);
    }
    expect(snapshot(session.run).stateHash).toBe(dispatched.finalHash);
  }, 90_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(runDispatcherNoopYear).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
