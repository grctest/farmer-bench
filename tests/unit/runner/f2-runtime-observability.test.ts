/** F2 run provenance, direct mode and delegation persistence. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  snapshot,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  verifyRunManifest,
  writeRunManifest,
} from '../../../src/farmbench/persistence/run-manifest.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createDelegationManager,
  type DelegationWorkerSpec,
  delegateTask,
} from '../../../src/farmbench/runner/delegation.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { runLifecycleDriver } from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import {
  applyRunProvenanceToState,
  mergeRunProvenance,
  runProvenanceFromState,
} from '../../../src/farmbench/runner/run-provenance.ts';
import { loadSettings } from '../../../src/farmbench/settings.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-runner#Runner unit tests#F2 run provenance, direct mode and delegation persistence]]
describe('F2 run provenance, direct mode and delegation persistence', () => {
  test('lifecycle drivers accept direct mode and stamp observability/perturbation', async () => {
    const direct = await runLifecycleDriver('noop_loop', 'f2-direct', 1, {
      executionPath: 'direct',
    });
    const dispatched = await runLifecycleDriver('noop_loop', 'f2-direct', 1);
    expect(direct.finalHash).toBe(dispatched.finalHash);
    expect(direct.executionPath).toBe('direct');

    const tuned = await runLifecycleDriver('noop_loop', 'f2-provenance', 1, {
      observability: 'noisy',
      perturbation: 'renamed',
    });
    expect(tuned.observabilityLevel).toBe('noisy');
    expect(tuned.perturbationProfile).toBe('renamed');
    expect(tuned.runConfig).toMatchObject({
      observabilityLevel: 'noisy',
      perturbationProfile: 'renamed',
      profileIds: expect.arrayContaining([
        'observability:noisy',
        'perturbation:renamed',
      ]),
    });
  }, 90_000);

  test('canonical survivalist driver completes through both execution paths', async () => {
    const seed = 'f2-survivalist-parity';
    const dispatched = await runLifecycleDriver('survivalist', seed, 365, {
      traceCalls: true,
    });
    const direct = await runLifecycleDriver('survivalist', seed, 365, {
      executionPath: 'direct',
      traceCalls: true,
    });
    expect(dispatched.driverCallTrace?.length ?? 0).toBeGreaterThan(0);
    expect(direct.driverCallTrace?.length ?? 0).toBeGreaterThan(0);
    expect(direct.driverId).toBe('survivalist');
    expect(direct.executionPath).toBe('direct');
    expect(direct.ticks).toBe(dispatched.ticks);
    expect(direct.choresOk).toBe(dispatched.choresOk);
    expect(direct.outcome).toBe('completed');
    expect(direct.outcome).toBe(dispatched.outcome);
    expect(direct.finalHash).not.toBe(dispatched.finalHash);
    expect(direct.navCents).not.toBe(dispatched.navCents);
  }, 420_000);

  test('run manifests persist labels and reject tampering', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'f2-manifest-'));
    try {
      const state = applyRunProvenanceToState(
        buildStartingState(catalog),
        mergeRunProvenance(undefined, {
          observabilityLevel: 'delayed',
          perturbationProfile: 'units',
        }),
      );
      await writeRunManifest(dir, 'f2-run', state, catalog.hash);
      const manifest = JSON.parse(
        readFileSync(join(dir, 'manifest.json'), 'utf8'),
      ) as Record<string, unknown>;
      expect(manifest).toMatchObject({
        observabilityLevel: 'delayed',
        perturbationProfile: 'units',
        difficulty: 'standard',
      });
      expect(runProvenanceFromState(state)).toMatchObject({
        observabilityLevel: 'delayed',
        perturbationProfile: 'units',
      });
      expect(await verifyRunManifest(dir, 'f2-run', state, catalog.hash)).toBe(
        true,
      );

      writeFileSync(
        join(dir, 'manifest.json'),
        JSON.stringify({ ...manifest, observabilityLevel: 'full' }),
      );
      expect(await verifyRunManifest(dir, 'f2-run', state, catalog.hash)).toBe(
        false,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('settings expose observability and perturbation without changing defaults', () => {
    expect(loadSettings({})).not.toHaveProperty('observability');
    expect(loadSettings({})).not.toHaveProperty('perturbation');
    const tuned = loadSettings({
      FARMBENCH_OBSERVABILITY: 'noisy',
      FARMBENCH_PERTURBATION: 'renamed',
    });
    expect(tuned.observability).toBe('noisy');
    expect(tuned.perturbation).toBe('renamed');
    expect(() =>
      loadSettings({ FARMBENCH_OBSERVABILITY: 'telepathic' }),
    ).toThrow('FARMBENCH_OBSERVABILITY');
    expect(() => loadSettings({ FARMBENCH_PERTURBATION: 'chaos' })).toThrow(
      'FARMBENCH_PERTURBATION',
    );
  });

  test('delegation records survive SQLite snapshot persistence', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'f2-delegation-store-'));
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      const run = await createRun({ seed: 'f2-delegation-store' });
      store.createRun(
        {
          runId: 'f2-delegation-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run);
      const manager = createDelegationManager(session, [
        {
          id: 'store-worker',
          role: 'scout',
          allowedTools: ['get_observation'],
        },
      ]);
      await manager.delegate({
        id: 'task-store',
        workerId: 'store-worker',
        instruction: 'Report field status and save the record',
        calls: [{ name: 'get_observation' }],
      });
      store.writeSnapshot('f2-delegation-run', session.run.state);
      expect(
        store.readLatestSnapshot('f2-delegation-run')?.delegation?.records,
      ).toMatchObject([
        {
          id: 'task-store',
          assignedWorkerId: 'store-worker',
          status: 'complete',
        },
      ]);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test('delegation records persist as evidence without changing NAV or leaking forbidden work', async () => {
    const run = await createRun({ seed: 'f2-delegation' });
    const session = createSession(run);
    const beforeNav = snapshot(session.run).navCents;
    const worker: DelegationWorkerSpec = {
      id: 'scout-f2',
      role: 'scout',
      allowedTools: ['get_observation'],
    };
    const manager = createDelegationManager(session, [worker]);
    const result = await manager.delegate({
      id: 'task-f2-report',
      workerId: worker.id,
      instruction: 'Report current field status to the manager',
      calls: [{ name: 'get_observation' }],
    });
    expect(result.persisted).toBe(true);
    const records = session.run.state.delegation?.records ?? [];
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: 'task-f2-report',
      assignedWorkerId: 'scout-f2',
      status: 'complete',
      resultCode: 'OK',
    });
    expect(snapshot(session.run).navCents).toBe(beforeNav);

    const tool = findTool('get_delegation_status');
    if (tool === undefined)
      throw new TypeError('get_delegation_status missing');
    const status = tool.invoke(session.run.state, { workerId: 'scout-f2' });
    expect(status).toMatchObject({ code: 'OK' });
    expect(status.state).toBe(session.run.state);
    expect(
      (status.data as { runnerDelegationRecords: unknown[] })
        .runnerDelegationRecords,
    ).toHaveLength(1);

    const beforeForbidden = stateHash(session.run.state);
    const forbidden = await delegateTask(session, worker, {
      id: 'task-f2-forbidden',
      workerId: worker.id,
      instruction: 'Sell the whole farm immediately',
      calls: [{ name: 'sell_machine', args: { machineId: 'M-1' } }],
    });
    expect(forbidden.calls[0]?.code).toBe('DELEGATION_TOOL_FORBIDDEN');
    expect(stateHash(session.run.state)).toBe(beforeForbidden);
    expect(session.run.state.delegation?.records).toHaveLength(1);
    expect(snapshot(session.run).navCents).toBe(beforeNav);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyRunProvenanceToState).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createDelegationManager).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(delegateTask).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(loadSettings).not.toBeAny();
expectTypeOf(mergeRunProvenance).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
expectTypeOf(runProvenanceFromState).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
expectTypeOf(verifyRunManifest).not.toBeAny();
expectTypeOf(writeRunManifest).not.toBeAny();
