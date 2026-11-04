import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('failure lockout', () => {
  test('third identical failing call is locked for the phase', async () => {
    const run = await createRun({ seed: 'lockout-test' });
    const session = createSession(run);
    const first = await invokeTool(session, 'does_not_exist', {}, 'a');
    const second = await invokeTool(session, 'does_not_exist', {}, 'b');
    const third = await invokeTool(session, 'does_not_exist', {}, 'c');
    expect(first.code).toBe('UNKNOWN_TOOL');
    expect(second.code).toBe('UNKNOWN_TOOL');
    expect(third.code).toBe('LIMIT_REACHED');
  });
});

describe('reflection and day end', () => {
  test('reflect is limited to three rounds', async () => {
    const run = await createRun({ seed: 'reflect-test' });
    const session = createSession(run);
    await invokeTool(session, 'reflect');
    await invokeTool(session, 'reflect');
    await invokeTool(session, 'reflect');
    const fourth = await invokeTool(session, 'reflect');
    expect(fourth.code).toBe('REFLECTION_LIMIT');
  });

  test('end_day advances to next morning', async () => {
    const run = await createRun({ seed: 'end-day-test' });
    const session = createSession(run);
    const result = await invokeTool(session, 'end_day');
    expect(result.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.run.state.clock.day).toBe(2);
  });
});
