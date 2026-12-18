/** Replays a saved run and checks the regenerated state against its recorded result. */

import { loadCatalogBundle } from '../../catalog/loader.ts';
import { stateHash } from '../../engine/facade.ts';
import { gridLiveChecksum } from '../../engine/spatial/grid-tick.ts';
import {
  gridSnapshotStatus,
  readLatestGridSnapshots,
  restoreGridSnapshotsForReplay,
} from '../../persistence/grid-snapshots.ts';
import { decodeJsonArtifact } from '../../persistence/persisted-json.ts';
import { createSession, invokeTool } from '../../runner/dispatcher.ts';
import {
  cursorFrame,
  diffFramesWithToolCalls,
  formatFrameDiff,
  frameEventsView,
  frameLedgerView,
  openReplayCursor,
  seekCursor,
  stepCursor,
} from '../../runner/replay-cursor.ts';
import { SingleRunError, withSingleRun } from '../with-single-run.ts';

function strictEqualityRequested(explicit: boolean): boolean {
  return explicit || process.argv.includes('--strict');
}

export interface ReplayFrameView {
  readonly index: number;
  readonly tick: number;
  readonly day: number;
  readonly phase: string;
  readonly stateHash: string;
  readonly ledger: readonly {
    readonly id: string;
    readonly memo: string;
    readonly tick: number;
  }[];
  readonly events: readonly {
    readonly id: string;
    readonly eventId: string;
    readonly name: string;
  }[];
}

export async function runReplayFrames(
  dir: string,
  offset: number | undefined,
  limit: number | undefined,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const resolvedOffset = offset ?? 0;
  if (
    !Number.isSafeInteger(resolvedOffset) ||
    resolvedOffset < 0 ||
    (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1))
  ) {
    writeError('replay --frames requires --offset >= 0 and --limit >= 1');
    return 2;
  }
  try {
    return await withSingleRun(
      dir,
      { readonly: true },
      'replay',
      async (store, runId) => {
        const cursor = openReplayCursor(store, runId, {
          ...(offset === undefined ? {} : { offset: resolvedOffset }),
          ...(limit === undefined ? {} : { limit }),
        });
        const frames: ReplayFrameView[] = [];
        let current = cursor;
        for (;;) {
          const frame = cursorFrame(current);
          frames.push({
            index: frame.index,
            tick: frame.tick,
            day: frame.day,
            phase: frame.phase,
            stateHash: frame.stateHash,
            ledger: frameLedgerView(frame),
            events: frameEventsView(frame),
          });
          const next = stepCursor(current, 1);
          if (next.position === current.position) break;
          current = next;
        }
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_replay_frames',
              schemaVersion: 1,
              runId,
              offset: resolvedOffset,
              limit: limit ?? null,
              count: frames.length,
              frames,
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
      error instanceof Error ? error.message : 'Replay frames failed.',
    );
    return 1;
  }
}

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
        const diff = diffFramesWithToolCalls(
          from,
          to,
          store.listProviderTurns(runId),
        );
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
              ...(diff.intervalToolCalls === undefined
                ? {}
                : { intervalToolCalls: diff.intervalToolCalls }),
              ...(diff.intervalToolCallIds === undefined
                ? {}
                : { intervalToolCallIds: diff.intervalToolCallIds }),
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

/** Restores persisted grid truth into a fresh session and resumes the season. */
export async function runReplayResume(
  dir: string,
  untilDay: number | undefined,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
  strict = false,
): Promise<number> {
  if (
    untilDay !== undefined &&
    (!Number.isSafeInteger(untilDay) || untilDay < 1)
  ) {
    writeError('replay --resume --until-day requires a positive integer day');
    return 2;
  }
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
        const records = readLatestGridSnapshots(store.db, runId);
        const snapshots = store.readSnapshotStates(runId);
        const resumeAt = snapshots.at(-1);
        if (resumeAt === undefined) {
          writeError('Run has no committed snapshot to resume from.');
          return 1;
        }
        const catalog = await loadCatalogBundle();
        const session = createSession(
          {
            seed: run.meta.seed,
            catalogHash: run.meta.catalogHash,
            catalog,
            state: resumeAt.state,
          },
          undefined,
          undefined,
          { gridSnapshots: records },
        );
        const restoredChecksum = gridLiveChecksum(session.gridWorld);
        const target =
          untilDay === undefined
            ? undefined
            : [...snapshots]
                .reverse()
                .find((entry) => entry.clock.day <= untilDay);
        if (untilDay !== undefined && target === undefined) {
          writeError(
            `replay --resume --until-day ${untilDay} has no committed snapshot at or before that day`,
          );
          return 2;
        }
        const targetTick = target?.tick ?? run.state.clock.ticks;
        let advancedPhases = 0;
        while (
          session.run.state.clock.ticks < targetTick &&
          advancedPhases < 100_000
        ) {
          await invokeTool(session, 'end_phase');
          advancedPhases += 1;
        }
        if (session.run.state.clock.ticks < targetTick) {
          writeError(
            `replay --resume advanced ${advancedPhases} phases without reaching tick ${targetTick}`,
          );
          return 1;
        }
        const resumedStateHash = stateHash(session.run.state);
        const uninterruptedStateHash =
          target?.stateHash ?? stateHash(run.state);
        const equal = resumedStateHash === uninterruptedStateHash;
        const strictEnabled = strictEqualityRequested(strict);
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_replay_resume',
              schemaVersion: 1,
              runId,
              resumeTick: resumeAt.tick,
              untilDay: target?.clock.day ?? run.state.clock.day,
              advancedPhases,
              restoredFields: records.map(({ record }) => record.fieldId),
              restoredChecksum,
              resumedChecksum: gridLiveChecksum(session.gridWorld),
              resumedStateHash,
              uninterruptedStateHash,
              equal,
            },
            null,
            2,
          ),
        );
        return strictEnabled && !equal ? 1 : 0;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(
      error instanceof Error ? error.message : 'Run replay resume failed.',
    );
    return 1;
  }
}

/** Run replay. */
export async function runReplay(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
  options: {
    readonly resume?: boolean;
    readonly untilDay?: number;
    readonly strict?: boolean;
    readonly frames?: boolean;
    readonly offset?: number;
    readonly limit?: number;
  } = {},
): Promise<number> {
  if (options.frames === true) {
    return runReplayFrames(
      dir,
      options.offset,
      options.limit,
      writeOutput,
      writeError,
    );
  }
  if (options.resume === true) {
    return runReplayResume(
      dir,
      options.untilDay,
      writeOutput,
      writeError,
      options.strict === true,
    );
  }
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
