/** Replays a saved run and checks the regenerated state against its recorded result. */

import { loadCatalogBundle } from '../../catalog/loader.ts';
import { gridLiveChecksum } from '../../engine/spatial/grid-tick.ts';
import {
  gridSnapshotStatus,
  readLatestGridSnapshots,
  restoreGridSnapshotsForReplay,
} from '../../persistence/grid-snapshots.ts';
import { decodeJsonArtifact } from '../../persistence/persisted-json.ts';
import { createSession } from '../../runner/dispatcher.ts';
import {
  cursorFrame,
  diffFrames,
  formatFrameDiff,
  openReplayCursor,
  seekCursor,
} from '../../runner/replay-cursor.ts';
import { SingleRunError, withSingleRun } from '../with-single-run.ts';

// @lat: [[cli-commands#CLI commands#Replay, timeline, and diff]]
/** Replays the state diff between two ticks without re-executing the run. */
export async function runReplayDiff(
  dir: string,
  fromTick: number,
  toTick: number,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    return await withSingleRun(
      dir,
      { readonly: true },
      'replay',
      async (store, runId) => {
        const cursor = openReplayCursor(store, runId);
        const from = cursorFrame(seekCursor(cursor, fromTick));
        const to = cursorFrame(seekCursor(cursor, toTick));
        const diff = diffFrames(from, to);
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_state_diff',
              schemaVersion: 1,
              runId,
              fromTick: diff.fromTick,
              toTick: diff.toTick,
              cashDeltaCents: diff.cashDeltaCents,
              navDeltaCents: diff.navDeltaCents,
              addedPostingIds: diff.addedPostingIds,
              removedPostingIds: diff.removedPostingIds,
              addedEventIds: diff.addedEventIds,
              removedEventIds: diff.removedEventIds,
              addedNoticeIds: diff.addedNoticeIds,
              removedNoticeIds: diff.removedNoticeIds,
              lotDeltas: diff.lotDeltas,
              workOrderDeltas: diff.workOrderDeltas,
              rendered: formatFrameDiff(diff),
            },
            null,
            2,
          ),
        );
        return 0;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(
      error instanceof Error ? error.message : 'Run state diff failed.',
    );
    return 1;
  }
}

/** Run replay. */
export async function runReplay(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    return await withSingleRun(
      dir,
      { readonly: true },
      'replay',
      async (store, runId) => {
        const run = store.readRun(runId);
        if (run === null) {
          writeError('Run has no readable state snapshot.');
          return 1;
        }
        const dayLogs = store.listDayLogs(runId).map((entry) => ({
          day: entry.day,
          phase: entry.phase,
          tick: entry.tick,
          payload: decodeJsonArtifact(
            entry.payload,
            `day log ${runId}:${entry.day}/${entry.phase}`,
          ),
        }));
        const snapshots = store.listSnapshots(runId);
        const score = store.readRunScore(runId);
        const gridStatus = gridSnapshotStatus(store.db, runId);
        const gridReplay = restoreGridSnapshotsForReplay(store.db, runId);
        const catalog = await loadCatalogBundle();
        const resumedSession = createSession(
          {
            seed: run.meta.seed,
            catalogHash: run.meta.catalogHash,
            catalog,
            state: run.state,
          },
          undefined,
          undefined,
          { gridSnapshots: readLatestGridSnapshots(store.db, runId) },
        );
        const resumedChecksum = gridLiveChecksum(resumedSession.gridWorld);
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_replay',
              schemaVersion: 1,
              runId,
              status: run.meta.status,
              createdAt: run.meta.createdAt,
              catalogHash: run.meta.catalogHash,
              score,
              dayLogs,
              snapshots,
              gridStatus,
              gridReplay: {
                snapshotId: gridStatus.snapshotId,
                restoredFields: gridReplay.restored,
                checksum: gridReplay.checksum,
                resumedChecksum,
                resumedMatches: resumedChecksum === gridReplay.checksum,
              },
            },
            null,
            2,
          ),
        );
        return 0;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(error instanceof Error ? error.message : 'Run replay failed.');
    return 1;
  }
}
