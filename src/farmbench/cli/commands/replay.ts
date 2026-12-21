/** Replays a saved run and checks the regenerated state against its recorded result. */

import { loadCatalogBundle } from '../../catalog/loader.ts';
import {
  assertProbeAuthorized,
  buildProbeDigest,
  type ProbeCall,
  type ProbeTickHash,
  probeDigestsMatch,
  recordProbeCall,
  recordProbeTickHash,
} from '../../engine/authorized-probe.ts';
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
import { stateIdentity } from '../../validity/state-identity.ts';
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
        const newest = snapshots.at(-1);
        if (newest === undefined) {
          writeError('Run has no committed snapshot to resume from.');
          return 1;
        }
        // Resolve the exact frame to verify before opening a session: resuming
        // from the newest snapshot could never replay a target at or before it.
        let target: (typeof snapshots)[number] | undefined;
        let targetIndex = -1;
        if (untilDay !== undefined) {
          for (let index = snapshots.length - 1; index >= 0; index -= 1) {
            const entry = snapshots[index];
            if (entry !== undefined && entry.clock.day <= untilDay) {
              target = entry;
              targetIndex = index;
              break;
            }
          }
          if (target === undefined) {
            writeError(
              `replay --resume --until-day ${untilDay} has no committed snapshot at or before that day`,
            );
            return 2;
          }
        }
        // Replay from the frame BEFORE the target: resuming at the target
        // itself would compare it with itself and verify nothing.
        const resumeIndex =
          target === undefined
            ? snapshots.length - 1
            : Math.max(0, targetIndex - 1);
        const resumeFrom = snapshots[resumeIndex] ?? newest;
        const catalog = await loadCatalogBundle();
        const session = createSession(
          {
            seed: run.meta.seed,
            catalogHash: run.meta.catalogHash,
            catalog,
            state: resumeFrom.state,
          },
          undefined,
          undefined,
          { gridSnapshots: records },
        );
        const restoredChecksum = gridLiveChecksum(session.gridWorld);
        const targetTick = target?.tick ?? run.state.clock.ticks;
        const replayPerformed = targetTick > resumeFrom.tick;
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
        // Compare like with like: both sides are domain-prefixed canonical
        // hashes. The stored snapshot digest is the raw SHA-256 family and is
        // exposed separately through `stateIdentity` (F-03 crosswalk).
        const uninterruptedStateHash =
          target === undefined
            ? stateHash(run.state)
            : stateIdentity(target.state).canonical;
        const equal = resumedStateHash === uninterruptedStateHash;
        const strictEnabled = strictEqualityRequested(strict);
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_replay_resume',
              schemaVersion: 1,
              runId,
              resumeTick: resumeFrom.tick,
              verifiedTick: targetTick,
              replayPerformed,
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

/**
 * Executed canonical replay-equality probe (F-06). Replays the same persisted
 * frame twice with no provider, recording every resolved dispatcher call and
 * committed state hash, then compares the two canonical probe digests. The
 * `--probe` flag is the operator's explicit authorization for recording.
 */
export async function runReplayProbe(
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
        assertProbeAuthorized({ authorized: true, scope: 'fixed-seed-replay' });
        const run = store.readRun(runId);
        if (run === null) {
          writeError('Run has no readable state snapshot.');
          return 1;
        }
        const snapshots = store.readSnapshotStates(runId);
        const resumeFrom = snapshots[0];
        if (resumeFrom === undefined) {
          writeError('replay --probe requires a committed snapshot.');
          return 2;
        }
        const targetTick =
          snapshots[snapshots.length - 1]?.tick ?? resumeFrom.tick;
        const records = readLatestGridSnapshots(store.db, runId);
        const catalog = await loadCatalogBundle();
        const replayOnce = async (): Promise<string> => {
          const session = createSession(
            {
              seed: run.meta.seed,
              catalogHash: run.meta.catalogHash,
              catalog,
              state: resumeFrom.state,
            },
            undefined,
            undefined,
            { gridSnapshots: records },
          );
          let calls: readonly ProbeCall[] = [];
          let tickHashes: readonly ProbeTickHash[] = [];
          let advanced = 0;
          while (
            session.run.state.clock.ticks < targetTick &&
            advanced < 100_000
          ) {
            const envelope = await invokeTool(session, 'end_phase');
            advanced += 1;
            const tick = session.run.state.clock.ticks;
            calls = recordProbeCall(calls, {
              tool: 'end_phase',
              tick,
              day: session.run.state.clock.day,
            });
            tickHashes = recordProbeTickHash(tickHashes, {
              tick,
              stateHash: envelope.stateHash || stateHash(session.run.state),
            });
          }
          if (session.run.state.clock.ticks < targetTick) {
            throw new Error(
              `replay --probe stopped after ${advanced} phases before tick ${targetTick}`,
            );
          }
          return buildProbeDigest({
            seed: run.meta.seed,
            rulesetId: 'realism_v1',
            calls,
            tickHashes,
            terminalHash: stateHash(session.run.state),
          });
        };
        const firstDigest = await replayOnce();
        const secondDigest = await replayOnce();
        const equal = probeDigestsMatch(firstDigest, secondDigest);
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_replay_probe',
              schemaVersion: 1,
              runId,
              scope: 'fixed-seed-replay',
              resumeTick: resumeFrom.tick,
              targetTick,
              firstDigest,
              secondDigest,
              equal,
            },
            null,
            2,
          ),
        );
        return equal ? 0 : 1;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(
      error instanceof Error ? error.message : 'Run replay probe failed.',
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
  // `--probe` is accepted alongside `--resume` (the CLI router forwards the
  // flag); it is the operator's explicit authorization to record and compare
  // canonical replay digests.
  if (process.argv.includes('--probe')) {
    return runReplayProbe(dir, writeOutput, writeError);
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
