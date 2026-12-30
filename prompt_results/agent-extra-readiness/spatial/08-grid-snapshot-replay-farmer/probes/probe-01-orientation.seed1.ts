/** Probe 1: under --seed 1 does the agent see grid snapshot ids/checksums and a replay path via tools? */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { gridLiveChecksum } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { createManagedRun } from '../../../../../src/farmbench/persistence/run-manager.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });

const gridTools = listTools()
  .map((tool) => tool.name)
  .filter((name) => /grid|snapshot|replay|restore|delta/i.test(name));

const obs = buildObservation(run.state, { catalog, seed: '1' });
const obsText = JSON.stringify(obs);
const obsMentions = {
  grid: obsText.includes('grid'),
  snapshot: obsText.includes('snapshot'),
  checksum: obsText.includes('checksum'),
  replay: obsText.includes('replay'),
};

const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-grid-probe-'));
const opened = await createManagedRun(
  { dataDir },
  {
    provider: 'probe',
    modelKey: 'probe',
    runId: 'probe-01',
    seed: '1',
    catalogHash: catalog.hash,
    state: run.state,
  },
);
const session = createSession(run, undefined, { runId: 'probe-01', store: opened.store });

const before = await invokeTool(session, 'get_grid_status', {});
const firstField = (before.data as { grids?: { fieldId: string }[] })?.grids?.[0]?.fieldId;

// Advance one phase so a phase commit persists grid rows.
const phase = await invokeTool(session, 'end_phase', {});
const after = await invokeTool(session, 'get_grid_status', { fieldId: firstField, limit: 5 });
const afterData = after.data as Record<string, unknown>;
const row = ((afterData['grids'] as Record<string, unknown>[]) ?? [])[0] ?? {};

console.log(JSON.stringify({
  seed: '1',
  fieldCount: run.state.fields.length,
  gridToolNames: gridTools,
  observationMentions: obsMentions,
  beforePersistence: {
    snapshotId: (before.data as Record<string, unknown>)['snapshotId'] ?? null,
    liveGridChecksum: ((before.data as { grids?: { liveGrid?: { liveChecksum?: string } }[] })?.grids?.[0]?.liveGrid?.liveChecksum) ?? null,
  },
  endPhase: { ok: phase.ok, code: phase.code, tick: session.run.state.clock.ticks },
  afterCommitGetGridStatus: {
    snapshotId: afterData['snapshotId'] ?? null,
    snapshotLayerCount: (row['snapshotLayers'] as unknown[] | undefined)?.length ?? 0,
    sampleLayers: ((row['snapshotLayers'] as unknown[]) ?? []).slice(0, 3),
    liveChecksum: (row['liveGrid'] as { liveChecksum?: string } | undefined)?.liveChecksum ?? null,
    worldChecksum: gridLiveChecksum(session.gridWorld),
  },
}, null, 2));

await opened.close();
rmSync(dataDir, { recursive: true, force: true });
