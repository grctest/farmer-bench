import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeBatch,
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
    expect(session.roundsUsed).toBe(3);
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

  test('phase budget counts a tool batch as one round and allows phase closure', async () => {
    const run = await createRun({ seed: 'round-budget-test' });
    const session = createSession(run);
    for (let round = 0; round < 4; round += 1) {
      expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
    }

    const batch = await invokeBatch(session, [
      { name: 'get_observation' },
      { name: 'get_observation' },
    ]);

    expect(batch).toHaveLength(2);
    expect(batch.every((result) => result.code === 'OK')).toBe(true);
    expect(batch[0]?.roundsUsed).toBe(5);
    expect(batch[0]?.roundsLeft).toBe(0);
    expect(session.roundsUsed).toBe(5);
    expect((await invokeTool(session, 'get_observation')).code).toBe(
      'ROUND_BUDGET_EXHAUSTED',
    );
    expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('afternoon');
    expect(session.roundsUsed).toBe(0);
  });

  test('a batch cannot exceed the per-round tool-call cap', async () => {
    const run = await createRun({ seed: 'round-call-cap-test' });
    const session = createSession(run);
    const allowedCalls = Array.from({ length: 12 }, () => ({
      name: 'get_observation',
    }));
    const allowed = await invokeBatch(session, allowedCalls);
    expect(allowed).toHaveLength(12);
    expect(allowed.every((result) => result.code === 'OK')).toBe(true);
    expect(session.roundsUsed).toBe(1);

    const calls = Array.from({ length: 13 }, () => ({
      name: 'get_observation',
    }));

    await expect(invokeBatch(session, calls)).rejects.toThrow(
      /at most 12 tool calls/,
    );
    expect(session.roundsUsed).toBe(1);
  });

  test('replaying a cached batch does not consume another round', async () => {
    const run = await createRun({ seed: 'idempotent-batch-round-test' });
    const session = createSession(run);
    const call = { name: 'get_observation', callId: 'batch-observation' };
    const first = await invokeBatch(session, [call]);
    const replay = await invokeBatch(session, [call]);

    expect(first[0]?.stateHash).toBe(replay[0]?.stateHash);
    expect(session.roundsUsed).toBe(1);
  });
});
