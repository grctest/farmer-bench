/**
 * Probe 4 — seed 1: persist sections, entries and the archive through the
 * run-store phase commit, then restore a session from the persisted state.
 * Run: bun prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/probes/probe-04-persistence.seed1.ts
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const dir = mkdtempSync(join(tmpdir(), 'farmbench-memory-audit-'));
const store = openRunStore(join(dir, 'run.sqlite'));
const runId = 'memory-audit-seed1-run';
try {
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

  await invokeTool(session, 'update_memory', {
    section: 'plans',
    value: 'legacy plan',
  });
  await invokeTool(session, 'update_memory', {
    patch: { plans: { p1: { text: 'first' } } },
  });
  await invokeTool(session, 'update_memory', {
    patch: { plans: { p1: { text: 'second' }, p2: { text: 'keep' } } },
  });
  await invokeTool(session, 'update_memory', {
    patch: { plans: { p2: null } },
  });

  const beforePersist = {
    sections: session.run.state.memory?.sections,
    entries: session.run.state.memory?.entries,
    archive: session.run.state.memory?.archive,
  };

  await invokeTool(session, 'end_phase', {});

  const snapshots = store.readSnapshotStates(runId);
  const latest = snapshots.at(-1);
  const persistedMemory = latest?.state.memory;

  const memoryRow = store.db
    .query(
      'SELECT memory_json FROM memory_snapshot WHERE snapshot_id = (SELECT MAX(id) FROM state_snapshot WHERE run_id = ?)',
    )
    .get(runId) as { memory_json: string } | null;
  const storedJson = memoryRow === null ? null : JSON.parse(memoryRow.memory_json);

  const restoredSession = createSession(
    { ...run, state: latest?.state ?? run.state },
  );
  const restoredRead = await invokeTool(restoredSession, 'get_memory', {});
  const getMemoryTool = findTool('get_memory');
  const restoredArchivePage = getMemoryTool?.invoke(restoredSession.run.state, {
    archive: true,
    cursor: 0,
    limit: 10,
  });

  const out = {
    seed: '1',
    runId,
    beforePersist: {
      sections: beforePersist.sections,
      entryIds: Object.keys(beforePersist.entries?.plans ?? {}),
      archiveLength: beforePersist.archive?.length,
      archiveReasons: (beforePersist.archive ?? []).map((e: any) => e.reason),
    },
    persistedSnapshot: {
      snapshotCount: snapshots.length,
      sectionPlans: persistedMemory?.sections?.plans,
      entryIds: Object.keys(persistedMemory?.entries?.plans ?? {}),
      entryP1: persistedMemory?.entries?.plans?.p1,
      archiveLength: persistedMemory?.archive?.length,
      archive: persistedMemory?.archive,
    },
    memorySnapshotRow: {
      present: storedJson !== null,
      sections: storedJson?.sections,
      entryIds: Object.keys(storedJson?.entries?.plans ?? {}),
      archiveLength: storedJson?.archive?.length,
    },
    restoredSession: {
      readCode: restoredRead.code,
      sections: (restoredRead.data as any)?.sections,
      archiveLength: (restoredRead.data as any)?.archive?.length,
      archivePageCode: restoredArchivePage?.code,
      archivePageItems: (restoredArchivePage?.data as any)?.items?.length,
    },
  };
  console.log(JSON.stringify(out, null, 2));
} finally {
  store.close();
  rmSync(dir, { recursive: true, force: true });
}
