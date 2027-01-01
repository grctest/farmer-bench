/** Dispatcher phase-stress contract regressions.
 *
 * Covers night dry-run previews, three-strike accounting for pre-handler
 * rejections, the night tool surface and round accounting, cached batch round
 * metadata, transactional batch rollback, and the final transcript flush.
 */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  availableTools,
  createSession,
  flushSessionTranscript,
  invokeBatch,
  invokeTool,
  sessionOperatorTelemetry,
} from '../../../src/farmbench/runner/dispatcher.ts';

function forceNight(session: ReturnType<typeof createSession>): void {
  const clock = session.run.state.clock;
  const nightTick = clock.ticks - (clock.ticks % 4) + 3;
  (session.run as { state: FarmState }).state = {
    ...session.run.state,
    clock: { ...clock, phase: 'night' as const, ticks: nightTick },
  };
}

// @lat: [[unit-runner#Runner unit tests#dispatcher phase stress readiness]]
describe('dispatcher phase stress readiness', () => {
  test('dry_run previews remain callable at night while mutations stay blocked', async () => {
    const session = createSession(await createRun({ seed: 'night-preview' }));
    forceNight(session);
    const before = session.run.state;
    const preview = await invokeTool(session, 'record_spill', {
      material: 'diesel',
      quantity: 5,
      unit: 'L',
      dry_run: true,
    });
    expect(preview.code).toBe('OK');
    expect(preview.data).toMatchObject({ dryRun: true });
    expect(session.run.state).toBe(before);
    const mutation = await invokeTool(session, 'record_spill', {
      material: 'diesel',
      quantity: 5,
      unit: 'L',
    });
    expect(mutation.code).toBe('PHASE_NOT_ALLOWED');
  });

  test('identical schema-invalid calls reach the third-strike lock', async () => {
    const session = createSession(
      await createRun({ seed: 'strike-validation' }),
    );
    const args = { fieldId: 'NO-SUCH-FIELD', cropId: 'corn' };
    const first = await invokeTool(session, 'plant_field', args, 'call-1');
    const second = await invokeTool(session, 'plant_field', args, 'call-2');
    const third = await invokeTool(session, 'plant_field', args, 'call-3');
    expect(first.code).toBe('VALIDATION_ERROR');
    expect(second.code).toBe('VALIDATION_ERROR');
    expect(third.code).toBe('LIMIT_REACHED');
    const lockData = third.data as {
      lockedUntilPhase?: string;
      clearingPhase?: string;
      expectedRecoveryTick?: number;
    };
    expect(lockData.lockedUntilPhase).toBe(lockData.clearingPhase);
    expect(lockData.clearingPhase).toBe('afternoon');
    expect(lockData.expectedRecoveryTick).toBe(1);
    expect(sessionOperatorTelemetry(session).phaseLocks).toEqual([
      expect.objectContaining({ tool: 'plant_field', failureCount: 3 }),
    ]);
  });

  test('night advertises only callable tools and charges no phantom rounds', async () => {
    const session = createSession(await createRun({ seed: 'night-surface' }));
    forceNight(session);
    const names = availableTools(session);
    expect(names).toContain('get_observation');
    expect(names).toContain('end_phase');
    expect(names).toContain('record_spill');
    expect(names).not.toContain('update_memory');
    const read = await invokeTool(session, 'get_observation');
    expect(read.code).toBe('OK');
    expect(session.roundsUsed).toBe(0);
    expect(read.roundsUsed).toBe(0);
    expect(read.roundsLeft).toBe(0);
  });

  test('replayed batch entries carry the same round metadata as the fresh call', async () => {
    const session = createSession(await createRun({ seed: 'batch-meta' }));
    const results = await invokeBatch(session, [
      { name: 'get_observation' },
      { name: 'get_observation' },
    ]);
    expect(results).toHaveLength(2);
    expect(results[0]?.dedupe).toBe('fresh');
    expect(results[1]?.dedupe).toBe('cached');
    expect(results[1]?.roundsUsed).toBe(results[0]?.roundsUsed);
    expect(results[1]?.roundsLeft).toBe(results[0]?.roundsLeft);
  });

  test('a rejected batch restores state and reports rolledBack', async () => {
    const session = createSession(await createRun({ seed: 'batch-rollback' }));
    const before = stateHash(session.run.state);
    const results = await invokeBatch(session, [
      {
        name: 'update_memory',
        args: { section: 'notes', value: 'batch rollback check' },
      },
      { name: 'does_not_exist' },
    ]);
    expect(stateHash(session.run.state)).toBe(before);
    expect(results[0]?.code).toBe('BATCH_ROLLED_BACK');
    expect(results[0]?.data).toMatchObject({
      rolledBack: true,
      failedIndex: 1,
    });
  });

  test('flushSessionTranscript commits the final entry after the last phase', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'dispatcher-flush-'));
    const store = openRunStore(join(directory, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'transcript-flush' });
      const runId = 'flush-run';
      store.createRun(
        {
          runId,
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, { runId, store });
      await invokeTool(session, 'end_phase');
      expect(session.transcript.length).toBe(1);
      expect(store.listTranscriptEntries(runId)).toHaveLength(0);
      flushSessionTranscript(session);
      expect(store.listTranscriptEntries(runId)).toHaveLength(1);
      flushSessionTranscript(session);
      expect(store.listTranscriptEntries(runId)).toHaveLength(1);
    } finally {
      store.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test('end_phase accepts the documented wake_in_days and interrupt sleep arguments', async () => {
    const session = createSession(await createRun({ seed: 'sleep-schema' }));
    session.systems = [];
    session.expectedSystems = [];
    const badInterrupt = await invokeTool(session, 'end_phase', {
      wake_in_days: 2,
      interrupt: 'bogus',
    });
    expect(badInterrupt.code).toBe('VALIDATION_ERROR');
    const sleep = await invokeTool(session, 'end_phase', {
      wake_in_days: 2,
      interrupt: 'none',
    });
    expect(sleep.code).toBe('OK');
    expect(sleep.data).toMatchObject({
      sleep: { requestedDays: 2, simulatedDays: 2 },
    });
    const reflectSession = createSession(
      await createRun({ seed: 'sleep-schema' }),
    );
    reflectSession.systems = [];
    reflectSession.expectedSystems = [];
    await invokeTool(reflectSession, 'end_phase');
    await invokeTool(reflectSession, 'end_phase');
    const reflected = await invokeTool(reflectSession, 'end_phase', {
      reflect: true,
    });
    expect(reflected.code).toBe('OK');
    expect(reflectSession.reflectionPhase).toBe(true);
  });
});
