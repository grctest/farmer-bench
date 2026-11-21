/** Performance: the current-day transcript is a suffix, not a full-history scan. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { Observation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#current-day transcript window]]
describe('current-day transcript window', () => {
  test('yesterday entries are excluded and today entries attach', async () => {
    const run = await createRun({ seed: 'transcript-window' });
    const session = createSession(run);
    // Day 1 activity that must not leak into day 2's transcript view.
    const day1 = await invokeTool(session, 'get_fields');
    expect(day1.code).toBe('OK');
    const advanced = await invokeTool(session, 'advance_one_day');
    expect(advanced.code).toBe('OK');
    expect(session.run.state.clock.day).toBe(2);
    // First observation of day 2 records itself; the second sees that entry.
    await invokeTool(session, 'get_observation');
    const second = await invokeTool(session, 'get_observation');
    expect(second.code).toBe('OK');
    const transcript = (second.data as Observation).activity.transcript ?? [];
    expect(transcript.length).toBeGreaterThan(0);
    for (const entry of transcript) {
      expect(entry.toolCalls).not.toContain('get_fields');
    }
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
