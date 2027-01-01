/** Seed-1 operations regression: locks, deadline visibility and faithful dry runs. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
  sessionOperatorTelemetry,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { DRY_RUN_DOMAINS as FALLBACK_DRY_RUN_DOMAINS } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  findTool,
  DRY_RUN_DOMAINS as REGISTRY_DRY_RUN_DOMAINS,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

describe('locks, deadlines and dry-run operations', () => {
  test('buildObservation projects phaseLocks when session telemetry is supplied', async () => {
    const run = await createRun({ seed: '1' });
    const locks = [
      {
        tool: 'unlay_machine',
        failureCount: 2,
        clearingPhase: 'afternoon',
        expectedRecoveryTick: 1,
      },
    ];
    const observation = buildObservation(run.state, { phaseLocks: locks });
    expect(observation.phaseLocks).toEqual(locks);
    const unsigned = buildObservation(run.state);
    expect(unsigned.phaseLocks).toBeUndefined();
  });

  test('known-tool third strike reports the computed clearing phase and clears on end_phase', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const args = { machineId: 'M-MISSING' };
    const first = await invokeTool(session, 'unlay_machine', args);
    const second = await invokeTool(session, 'unlay_machine', args);
    const third = await invokeTool(session, 'unlay_machine', args);
    expect(first.code).toBe('UNKNOWN_MACHINE');
    expect(second.code).toBe('UNKNOWN_MACHINE');
    expect(third.code).toBe('LIMIT_REACHED');
    expect(third.data).toMatchObject({
      tool: 'unlay_machine',
      lockedUntilPhase: 'afternoon',
      clearingPhase: 'afternoon',
      expectedRecoveryTick: 1,
    });
    expect(sessionOperatorTelemetry(session).phaseLocks).toContainEqual({
      tool: 'unlay_machine',
      failureCount: 3,
      clearingPhase: 'afternoon',
      expectedRecoveryTick: 1,
    });
    const observed = await invokeTool(session, 'get_observation');
    expect(observed.data).toMatchObject({
      phaseLocks: [{ tool: 'unlay_machine' }],
    });
    const advanced = await invokeTool(session, 'end_phase');
    expect(advanced.code).toBe('OK');
    const retried = await invokeTool(session, 'unlay_machine', args);
    expect(retried.code).toBe('UNKNOWN_MACHINE');
  });

  test('lay_up_machine dry run returns a faithful preview without mutating live state', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    const before = session.run.state;
    const preview = await invokeTool(session, 'lay_up_machine', {
      machineId,
      dry_run: true,
    });
    expect(preview.code).toBe('OK');
    expect(preview.data).toMatchObject({
      dryRun: true,
      tool: 'lay_up_machine',
      stateChanged: true,
    });
    expect(
      (preview.data as { previewChanges?: readonly string[] }).previewChanges,
    ).toContain('finance');
    expect(session.run.state).toBe(before);
  });

  test('advance_one_day refuses dry_run instead of faking a no-op preview', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const ticketsBefore = session.run.state.clock.ticks;
    const result = await invokeTool(session, 'advance_one_day', {
      dry_run: true,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data).toMatchObject({
      issues: [
        { path: '/dry_run', message: 'dry_run is not supported for this tool' },
      ],
    });
    expect(session.run.state.clock.ticks).toBe(ticketsBefore);
    expect(toolAcceptsDryRun('advance_one_day')).toBe(false);
  });

  test('deliver_to_coop honours its declared acceptsDryRun flag', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const tool = findTool('deliver_to_coop');
    if (tool === undefined) throw new Error('deliver_to_coop missing');
    expect(tool.acceptsDryRun).toBe(true);
    expect(toolAcceptsDryRun('deliver_to_coop')).toBe(true);
    expect(validateToolArgs(tool, { dry_run: true }).ok).toBe(true);
    const preview = await invokeTool(session, 'deliver_to_coop', {
      dry_run: true,
    });
    expect(preview.code).not.toBe('VALIDATION_ERROR');
    expect(preview.data).toMatchObject({
      dryRun: true,
      tool: 'deliver_to_coop',
    });
  });

  test('set_tax_election dry run returns a registered domain code, not HARNESS_ERROR', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const result = await invokeTool(session, 'set_tax_election', {
      dry_run: true,
    });
    expect(result.code).toBe('NO_BASIS');
    expect(result.ok).toBe(false);
  });

  test('one DRY_RUN_DOMAINS allowlist is shared by registry and schema fallbacks', () => {
    expect(REGISTRY_DRY_RUN_DOMAINS).toBe(FALLBACK_DRY_RUN_DOMAINS);
  });
});
