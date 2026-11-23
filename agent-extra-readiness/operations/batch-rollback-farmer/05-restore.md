# Stage 5 — Restore

## Question

Does `restoreSessionMutable` reset every captured watermark and transcript/idempotency buffer?

## Intended contract (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation:33-35` promises transactional batches; `lat.md/runner-internals.md#Turn transcripts:7-11` describes bounded transcript records; `lat.md/persistence-formats.md#Snapshot storage module:43-47` describes append cursors/watermarks; `lat.md/tools.md#Dispatcher sessions:17` describes idempotent invocation across rounds.

## What works

- `restoreSessionMutable` (`session-snapshot.ts#restoreSessionMutable:102-149`) restores `run`, `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase`, every reflection flag/day/year, `reflectionTracker.lastPostingCount`, `failureCounts`, `lockedCalls`, `idempotency`, `transcript.length`, `persistedTranscriptLength`, `lastReflectionResolved`, `toolNameCache`, and `snapshotCache = null`. Observed in scenario 1: `transcriptLength` 1→1, `idempotencySize` 1→1, `failureCounts {}`→`{}`, `lockedCalls []`→`[]`, clock ticks 0→0, work-order hash `2206d23d…` unchanged.
- `reflectionTracker.nextRevision` is restored with `Math.max` (`:116-119`), keeping revisions monotonic across a rollback — a deliberate anti-reuse choice.
- Persistence watermarks are restored: when `checkpoint !== null` and a store exists, `truncateRunAfter(runId, checkpoint)` is called and `lastCommitted` is set back to the checkpoint (`:140-148`). The persistence probe showed checkpoint `{dayLogId:0,snapshotId:1,transcriptId:0}` before and after, snapshot rows 1→1, and clock back to day 1/ticks 0 after a failed `advance_one_day` batch.
- The grid store is cleared and repopulated from the deep-cloned snapshot (`:130-133`), and the roll-up entry cache is invalidated (`:136`) so stale zone means cannot survive. The grid helper probe restored a deliberately corrupted raster exactly.

## What is broken or missing for an AI agent

- Because `failureCounts` and `lockedCalls` are restored, the failure that triggered rollback is forgotten (F1). This is the only captured guard seam whose reset is observably harmful.
- `harnessErrors` is not a captured seam (stage 2/F4). A handler that throws a non-domain error during the batch appends a typed `HarnessFault` (`pushHarnessError:871-878`) that remains after restore and is later reported as attempt-level evidence.
- Rollup-cache scalar stats (hits/misses/bumps/version) are not restored, only `entries` cleared; `sessionOperatorTelemetry:524-553` can report work that was rolled back.
- The restore is silent: no envelope or telemetry field says "restore happened" or which checkpoint was used. An agent reading `sessionOperatorTelemetry` sees only the single charged round and a clean transcript.

## Fix

1. Stop restoring `failureCounts`/`lockedCalls` from the snapshot (make guard counters monotonic within a phase), or reapply the failed call's strike bookkeeping after restore in `invokeBatch:1528-1535`.
2. Add `harnessErrorsLength` to the snapshot and truncate on restore; if faults must survive for diagnostics, tag them with the batch id and `rolledBack: true`.
3. Restore the five `RollupCache` scalars and publish a `lastRestore` record (checkpoint, failed tool, cleared transcript length) in `sessionOperatorTelemetry` for operator observability.

## Evidence citations

`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:102-149` (watermarks `:106-139`, checkpoint `:140-148`), `#snapshotSessionMutable:85-89`; `src/farmbench/runner/dispatcher.ts#pushHarnessError:871-878`, `#sessionOperatorTelemetry:524-553`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#RollupCache:36-43`; `--seed 1` probes `probe-09-rollback.ts` `report`, `probe-09-persist.ts` `persistence`, `probe-09-full.ts` `gridHelper`.
