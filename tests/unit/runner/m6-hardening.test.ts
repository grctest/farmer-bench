/** Failure lockout. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  MAX_REFLECTION_ROUNDS,
  PHASE_WINDOWS,
} from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#failure lockout]]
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
    const lockData = third.data as {
      lockedUntilPhase?: string;
      clearingPhase?: string;
      expectedRecoveryTick?: number;
    };
    expect(lockData.lockedUntilPhase).toBe(lockData.clearingPhase);
    expect(lockData.clearingPhase).toBe('afternoon');
    expect(lockData.expectedRecoveryTick).toBe(1);
    expect(session.roundsUsed).toBe(3);
  });

  test('a reused call id with different arguments is refused as a conflict', async () => {
    const run = await createRun({ seed: 'idempotency-key-test' });
    const session = createSession(run);
    const first = await invokeTool(session, 'get_observation', {}, 'shared-id');
    const second = await invokeTool(
      session,
      'get_upcoming_obligations',
      { horizonDays: 7 },
      'shared-id',
    );
    expect(first.code).toBe('OK');
    expect(second.code).toBe('VALIDATION_ERROR');
    expect(second.dedupe).toBe('conflict');
    const conflict = second.data as {
      reason?: string;
      originalFingerprint?: string;
      newFingerprint?: string;
    };
    expect(conflict.reason).toBe('CALL_ID_CONFLICT');
    expect(conflict.originalFingerprint).toBeString();
    expect(conflict.newFingerprint).toBeString();
    expect(conflict.originalFingerprint).not.toBe(conflict.newFingerprint);
    // The refused call neither ran nor charged another round.
    expect(session.roundsUsed).toBe(1);
  });
});

// @lat: [[unit-runner#Runner unit tests#reflection and day end]]
describe('reflection and day end', () => {
  test('reflect is limited to the reflection budget', async () => {
    const run = await createRun({ seed: 'reflect-test' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });
    expect(session.reflectionPhase).toBe(true);

    for (let round = 1; round < MAX_REFLECTION_ROUNDS; round += 1) {
      await invokeTool(session, 'reflect');
    }
    const third = await invokeTool(session, 'reflect');
    expect(third.phaseClosed).toMatchObject({
      reason: 'round_budget_exhausted',
      phase: 'reflection',
      nextPhase: 'morning',
    });
    const fourth = await invokeTool(session, 'reflect');
    expect(fourth.code).toBe('PHASE_NOT_ALLOWED');
  });

  test('Reflection opens after Night with memory tools and closes without another tick', async () => {
    const run = await createRun({ seed: 'reflection-window-test' });
    const session = createSession(run);
    const morningMemory = await invokeTool(session, 'get_memory');
    expect(morningMemory.availableTools).toContain('update_memory');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase', { reflect: true });

    expect(session.reflectionPhase).toBe(true);
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.run.state.clock.day).toBe(2);
    const memoryBatch = await invokeBatch(session, [
      { name: 'get_memory' },
      { name: 'get_memory' },
    ]);
    const memory = memoryBatch[0];
    if (memory === undefined) {
      throw new Error('Reflection memory call returned no result');
    }
    expect(memory.code).toBe('OK');
    expect(memory.roundsUsed).toBe(1);
    expect(memory.roundsLeft).toBe(MAX_REFLECTION_ROUNDS - 1);
    expect(session.reflectionRoundsUsed).toBe(1);
    expect(memory.availableTools).toContain('update_memory');
    expect(memory.availableTools).toContain('end_day');
    expect(memory.availableTools).toContain('reflect');
    expect(memory.availableTools).toContain('get_observation');

    const ticks = session.run.state.clock.ticks;
    const ended = await invokeTool(session, 'end_day');
    expect(ended.code).toBe('OK');
    expect(session.run.state.clock.ticks).toBe(ticks);
    expect(session.reflectionPhase).toBe(false);
  });

  test('quiet days skip Reflection unless explicitly requested', async () => {
    const quietRun = await createRun({ seed: 'quiet-reflection-test' });
    const quietSession = createSession(quietRun);
    quietSession.systems = [];
    quietSession.expectedSystems = [];
    const invalidReflect = await invokeTool(quietSession, 'end_phase', {
      reflect: 'yes',
    });
    expect(invalidReflect.code).toBe('VALIDATION_ERROR');
    await invokeTool(quietSession, 'end_phase');
    await invokeTool(quietSession, 'end_phase');
    const quietClose = await invokeTool(quietSession, 'end_phase');
    expect(quietSession.reflectionPhase).toBe(false);
    expect(quietClose.availableTools).toContain('update_memory');

    const requestedRun = await createRun({ seed: 'requested-reflection-test' });
    const requestedSession = createSession(requestedRun);
    requestedSession.systems = [];
    requestedSession.expectedSystems = [];
    await invokeTool(requestedSession, 'end_phase', { reflect: true });
    await invokeTool(requestedSession, 'end_phase');
    await invokeTool(requestedSession, 'end_phase');
    expect(requestedSession.reflectionPhase).toBe(true);
  });

  test('evening budget exhaustion opens Reflection after Night', async () => {
    const run = await createRun({ seed: 'evening-budget-test' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    let exhausted: Awaited<ReturnType<typeof invokeTool>> | undefined;
    for (let round = 1; round < PHASE_WINDOWS.evening.maxRounds; round += 1) {
      exhausted = await invokeTool(session, 'get_observation');
    }
    expect(exhausted?.phaseClosed).toMatchObject({
      phase: 'evening',
      nextPhase: 'reflection',
    });
    expect(session.reflectionPhase).toBe(true);
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.run.state.clock.day).toBe(2);
  });

  test('end_day advances to next morning', async () => {
    const run = await createRun({ seed: 'end-day-test' });
    const session = createSession(run);
    const result = await invokeTool(session, 'advance_one_day');
    expect(result.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.run.state.clock.day).toBe(2);
  });

  test('phase budget counts a tool batch as one round and closes on exhaustion', async () => {
    const run = await createRun({ seed: 'round-budget-test' });
    const session = createSession(run);
    for (
      let round = 0;
      round < PHASE_WINDOWS.morning.maxRounds - 1;
      round += 1
    ) {
      expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
    }

    const batch = await invokeBatch(session, [
      { name: 'get_observation' },
      { name: 'get_observation' },
    ]);

    expect(batch).toHaveLength(2);
    expect(batch.every((result) => result.code === 'OK')).toBe(true);
    expect(batch[0]?.roundsUsed).toBe(PHASE_WINDOWS.morning.maxRounds);
    expect(batch[0]?.roundsLeft).toBe(0);
    expect(batch[0]?.phaseClosed).toMatchObject({
      reason: 'round_budget_exhausted',
      phase: 'morning',
      nextPhase: 'afternoon',
      queuedWorkOrderIds: [],
    });
    expect(session.run.state.clock.phase).toBe('afternoon');
    expect(session.roundsUsed).toBe(0);
    expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
  });

  test('a rejected final-round call closes the phase and reports unfinished work', async () => {
    const run = await createRun({ seed: 'round-budget-failure-test' });
    const session = createSession(run);
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    for (
      let round = 0;
      round < PHASE_WINDOWS.morning.maxRounds - 2;
      round += 1
    ) {
      await invokeTool(session, 'get_observation');
    }

    const result = await invokeTool(session, 'does_not_exist');

    expect(result.code).toBe('UNKNOWN_TOOL');
    expect(result.phaseClosed).toMatchObject({
      reason: 'round_budget_exhausted',
      phase: 'morning',
      nextPhase: 'afternoon',
    });
    expect(result.phaseClosed?.unfinishedWorkOrderIds).toContain('WO-001');
    expect(session.run.state.clock.phase).toBe('afternoon');
    expect(session.roundsUsed).toBe(0);
  });

  test('a round batches as many tool calls as the model emits', async () => {
    const run = await createRun({ seed: 'round-call-cap-test' });
    const session = createSession(run);
    const calls = Array.from({ length: 13 }, () => ({
      name: 'get_observation',
    }));
    const results = await invokeBatch(session, calls);
    expect(results).toHaveLength(13);
    expect(results.every((result) => result.ok)).toBe(true);
    expect(session.roundsUsed).toBe(1);
  });

  test('replaying a cached batch does not consume another round', async () => {
    const run = await createRun({ seed: 'idempotent-batch-round-test' });
    const session = createSession(run);
    const call = { name: 'get_observation', callId: 'batch-observation' };
    const first = await invokeBatch(session, [call]);
    const replay = await invokeBatch(session, [call]);

    expect(first[0]?.stateHash).toBe(replay[0]?.stateHash);
    expect(first[0]?.dedupe).toBe('fresh');
    expect(replay[0]?.dedupe).toBe('cached');
    expect(session.roundsUsed).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeBatch).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
