/** Night mutation gate contract regressions.
 *
 * Covers the standard-loop evening cascade, resumed/forced night sessions,
 * read and dry-run survival, the night tool surface, and the night-specific
 * `enablingTool` hints.
 */
import { describe, expect, test } from 'bun:test';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  availableTools,
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Advance to the evening tick, then put the clock on the canonical night tick. */
function forceNightAfterEvening(
  session: ReturnType<typeof createSession>,
): void {
  const clock = session.run.state.clock;
  (session.run as { state: FarmState }).state = {
    ...session.run.state,
    clock: {
      ...clock,
      phase: 'night' as const,
      ticks: clock.ticks - (clock.ticks % 4) + 3,
    },
  };
  assertStateInvariants(session.run.state);
}

// @lat: [[unit-runner#Runner unit tests#night mutation gate]]
describe('night mutation gate', () => {
  test('end_phase from evening commits night and morning and reports skippedPhases', async () => {
    const session = createSession(
      await createRun({ seed: 'night-gate-cascade' }),
    );
    expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('evening');
    const ended = await invokeTool(session, 'end_phase');
    expect(ended.code).toBe('OK');
    expect(ended.data).toMatchObject({
      phase: 'morning',
      day: 2,
      skippedPhases: ['night'],
    });
    expect(session.run.state.clock).toMatchObject({
      day: 2,
      phase: 'morning',
      ticks: 4,
    });
  });

  test('forced night session reports interactive:false and admits read-only reads', async () => {
    const session = createSession(
      await createRun({ seed: 'night-gate-reads' }),
    );
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    forceNightAfterEvening(session);
    const before = stateHash(session.run.state);
    const observation = await invokeTool(session, 'get_observation');
    expect(observation.code).toBe('OK');
    expect(observation.data).toMatchObject({
      phase: 'night',
      rounds: { phase: 'night', max: 0, interactive: false },
    });
    for (const read of ['get_field_status', 'get_sensors', 'get_crop_guide']) {
      const result = await invokeTool(session, read);
      expect(result.code).toBe('OK');
    }
    expect(stateHash(session.run.state)).toBe(before);
  });

  test('forced night session blocks mutations, admits dry-run previews, and keeps end_phase callable', async () => {
    const session = createSession(
      await createRun({ seed: 'night-gate-mutations' }),
    );
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    forceNightAfterEvening(session);
    const names = availableTools(session);
    expect(names).toContain('get_observation');
    expect(names).toContain('end_phase');
    expect(names).not.toContain('update_memory');

    const preview = await invokeTool(session, 'record_spill', {
      material: 'diesel',
      quantity: 5,
      unit: 'L',
      dry_run: true,
    });
    expect(preview.code).toBe('OK');
    expect(preview.data).toMatchObject({ dryRun: true });

    const before = stateHash(session.run.state);
    const mutation = await invokeTool(session, 'update_memory', {
      section: 'notes',
      value: 'should not land at night',
    });
    expect(mutation.code).toBe('PHASE_NOT_ALLOWED');
    expect(stateHash(session.run.state)).toBe(before);

    // A mutating alias re-enters the same gate.
    const alias = await invokeTool(session, 'pause_spray', {
      workOrderId: 'WO-001',
    });
    expect(alias.code).toBe('PHASE_NOT_ALLOWED');

    const ended = await invokeTool(session, 'end_phase');
    expect(ended.code).toBe('OK');
    expect(session.run.state.clock).toMatchObject({
      day: 2,
      phase: 'morning',
      ticks: 4,
    });
  });

  test('blocks a mutation inside a batch at night', async () => {
    const session = createSession(
      await createRun({ seed: 'night-gate-batch' }),
    );
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    forceNightAfterEvening(session);
    const before = stateHash(session.run.state);
    const results = await invokeBatch(session, [
      { name: 'get_observation' },
      {
        name: 'plant_field',
        args: { fieldId: 'F-001', cropId: 'wheat', seedUnits: 100 },
      },
    ]);
    expect(results[1]?.code).toBe('PHASE_NOT_ALLOWED');
    expect(stateHash(session.run.state)).toBe(before);
  });

  test('night rejections point the enablingTool hint at end_phase', async () => {
    const session = createSession(
      await createRun({ seed: 'night-gate-hints' }),
    );
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    forceNightAfterEvening(session);
    const mae = await invokeTool(session, 'buy_machine', {});
    expect(mae.code).toBe('PHASE_NOT_ALLOWED');
    expect(mae.data).toMatchObject({ enablingTool: 'end_phase' });
    const endDay = await invokeTool(session, 'end_day');
    expect(endDay.code).toBe('NOT_IN_REFLECTION');
    expect(endDay.data).toMatchObject({ enablingTool: 'end_phase' });
  });

  test('seed-1 night-resume scenario keeps the gate live end-to-end', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    forceNightAfterEvening(session);
    const before = stateHash(session.run.state);
    const blocked = await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'wheat',
      seedUnits: 100,
    });
    expect(blocked.code).toBe('PHASE_NOT_ALLOWED');
    expect(stateHash(session.run.state)).toBe(before);
    const escaped = await invokeTool(session, 'end_phase');
    expect(escaped.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('morning');
  });
});
