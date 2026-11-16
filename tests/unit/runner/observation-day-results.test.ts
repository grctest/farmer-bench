/** Prior-day observation results. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#prior-day observation results]]
describe('prior-day observation results', () => {
  test('includes yesterday in the next morning when Reflection was skipped', async () => {
    const run = await createRun({
      seed: 'observation-yesterday-no-reflection',
    });
    const dayTwoRun = {
      ...run,
      state: { ...run.state, clock: clockAtTick(4) },
    };
    const session = createSession(dayTwoRun);
    session.systems = [];
    session.expectedSystems = [];

    const response = await invokeTool(session, 'get_observation');

    expect(response.code).toBe('OK');
    expect(response.data).toMatchObject({
      yesterday: { yearIndex: 0, day: 1 },
    });
  });

  test('omits yesterday after the prior day completed Reflection', async () => {
    const run = await createRun({ seed: 'observation-yesterday-reflection' });
    const session = createSession(run);
    session.systems = [];
    session.expectedSystems = [];

    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });
    expect(session.reflectionPhase).toBe(true);

    await invokeTool(session, 'end_day');
    const response = await invokeTool(session, 'get_observation');

    expect(response.code).toBe('OK');
    expect(response.data).not.toHaveProperty('yesterday');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
