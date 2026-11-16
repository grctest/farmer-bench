/** Envelope cache: identical state reuses hash/NAV; changed state recomputes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#envelope cache]]
describe('envelope cache', () => {
  test('reuses the snapshot while state is identical, recomputes on change', async () => {
    const run = await createRun({ seed: 'envelope-cache' });
    const session = createSession(run);
    session.systems = [];
    session.expectedSystems = [];
    const first = await invokeTool(session, 'get_observation');
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'get_observation');
    expect(second.code).toBe('OK');
    expect(second.stateHash).toBe(first.stateHash);
    expect(second.navCents).toBe(first.navCents);
    expect(first.navCents).toBe(computeNav(session.run.state).total);

    await invokeTool(session, 'end_phase');
    const third = await invokeTool(session, 'get_observation');
    expect(third.code).toBe('OK');
    expect(third.stateHash).not.toBe(first.stateHash);
    const fresh = snapshot(session.run);
    expect(third.stateHash).toBe(fresh.stateHash);
    expect(third.navCents).toBe(fresh.navCents);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
