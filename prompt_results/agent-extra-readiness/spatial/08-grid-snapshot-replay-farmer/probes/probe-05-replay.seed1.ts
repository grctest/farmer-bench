/** Probe 5: persisted grid replay vs uninterrupted run, seed 1, short horizon. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { gridLiveChecksum } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { readLatestGridSnapshots, restoreGridSnapshotsForReplay } from '../../../../../src/farmbench/persistence/grid-snapshots.ts';
import { createManagedRun } from '../../../../../src/farmbench/persistence/run-manager.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-grid-replay-'));
const run = await createRun({ seed: '1' });
const runId = 'probe-05';
const opened = await createManagedRun(
  { dataDir },
  {
    provider: 'probe',
    modelKey: 'probe',
    runId,
    seed: '1',
    catalogHash: catalog.hash,
    state: run.state,
  },
);

async function advance(session: ReturnType<typeof createSession>, phases: number) {
  for (let i = 0; i < phases; i += 1) {
    const r = await invokeTool(session, 'end_phase', {});
    if (!r.ok) throw new Error(`end_phase failed: ${r.code}`);
  }
}

const live = createSession(run, undefined, { runId, store: opened.store });
await advance(live, 3);
const liveStateHash = stateHash(live.run.state);
const liveGridChecksum = gridLiveChecksum(live.gridWorld);
const liveTick = live.run.state.clock.ticks;

const snapshots = opened.store.readSnapshotStates(runId);
const records = readLatestGridSnapshots(opened.store.db, runId);
const replay = restoreGridSnapshotsForReplay(opened.store.db, runId);

// Scenario A: replay from the opening state with the newest persisted grid records.
const fromOpening = createSession(
  { seed: '1', catalogHash: catalog.hash, catalog, state: snapshots[0]!.state },
  undefined,
  undefined,
  { gridSnapshots: records },
);
await advance(fromOpening, 3);
const openingStateHash = stateHash(fromOpening.run.state);
const openingGridChecksum = gridLiveChecksum(fromOpening.gridWorld);

// Scenario B: same replay but no grid snapshots restored at all.
const noGrid = createSession(
  { seed: '1', catalogHash: catalog.hash, catalog, state: snapshots[0]!.state },
  undefined,
  undefined,
  {},
);
await advance(noGrid, 3);
const noGridStateHash = stateHash(noGrid.run.state);
const noGridChecksum = gridLiveChecksum(noGrid.gridWorld);

// Scenario C: CLI --resume semantics: resume from newest snapshot state + newest records, advance zero.
const newestState = snapshots.at(-1)!;
const fromNewest = createSession(
  { seed: '1', catalogHash: catalog.hash, catalog, state: newestState.state },
  undefined,
  undefined,
  { gridSnapshots: records },
);
const newestStateHash = stateHash(fromNewest.run.state);
const newestGridChecksum = gridLiveChecksum(fromNewest.gridWorld);

console.log(JSON.stringify({
  tick: liveTick,
  snapshots: snapshots.map((s) => ({ tick: s.tick, hash: s.stateHash.slice(0, 16) })),
  gridRecords: records.length,
  restoreReplay: {
    checksum: replay.checksum,
    liveGridChecksum,
    restoredChecksumMatchesLive: replay.checksum === liveGridChecksum,
    verifiedChecksums: replay.verifiedChecksums,
  },
  scenarioA_fromOpeningWithLatestGrid: {
    stateHash: openingStateHash,
    liveStateHash,
    stateHashMatches: openingStateHash === liveStateHash,
    gridChecksum: openingGridChecksum,
    liveGridChecksum,
    gridChecksumMatches: openingGridChecksum === liveGridChecksum,
  },
  scenarioB_noGridRestore: {
    stateHash: noGridStateHash,
    stateHashMatchesLive: noGridStateHash === liveStateHash,
    gridChecksum: noGridChecksum,
    gridChecksumMatchesLive: noGridChecksum === liveGridChecksum,
    gridChecksumEqualsScenarioA: noGridChecksum === openingGridChecksum,
  },
  scenarioC_resumeNewestZeroAdvance: {
    stateHashMatchesLive: newestStateHash === liveStateHash,
    gridChecksum: newestGridChecksum,
    gridChecksumMatchesLive: newestGridChecksum === liveGridChecksum,
    advanceCount: 0,
  },
}, null, 2));

await opened.close();
rmSync(dataDir, { recursive: true, force: true });
