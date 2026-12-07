# Stage: atomic undo (state, ledger, transcript, idempotency)

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Failure branch of `invokeBatch` (`src/farmbench/runner/dispatcher.ts:1717-1739`). |
| Registration/availability | `restoreSessionMutable` is imported and called from `invokeBatch` (`dispatcher.ts:102-112`, `1728`). |
| Handler | Failed call returns a rejected envelope; the loop breaks immediately. |
| Engine mutation | `session.run = snapshot.run` restores the pre-batch run object (`session-snapshot.ts:106`). |
| Scheduler/Night caller | Not involved; rollback is synchronous inside the batch. |
| Persisted state/invariants | `session.persistence.store.truncateRunAfter(runId, snapshot.checkpoint)` removes day-log/snapshot/transcript rows past the checkpoint and resets append watermarks (`session-snapshot.ts:151-159`; `persistence/run-store.ts:1076-1113`). `session.lastCommitted = snapshot.checkpoint`. |
| Observation/alert | Earlier successful results are rewritten to `VALIDATION_ERROR` with `reason:'ROLLED_BACK'`, `rolledBack:true`, `failedIndex` (`dispatcher.ts:1783-1795`). |
| Ledger/NAV | Content-addressed ledger/event rows are intentionally retained by `truncateRunAfter` so a re-run converges instead of duplicating; watermarks reset to 0 forces a rescan (`run-store.ts:1102-1113`; `persistence/snapshot-storage.ts:142-160`). |
| Source symbol | `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`; `src/farmbench/runner/dispatcher.ts#invokeBatch`. |
| Evidence class | source-verified |

## Captured seams (`SessionMutableSnapshot`, `session-snapshot.ts:11-35`)

run identity, `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase`,
`reflectionPhase`, `reflectionEligible`, `reflectionRequested`, `reflectionDay`,
`reflectionYearIndex`, reflection tracker counters, `failureCounts`, `lockedCalls`,
`idempotency`, transcript length, persisted transcript length, deep-cloned `gridStore`,
`lastReflectionResolved`, `toolNameCache`, and the durable `checkpoint`.

## Restore behavior

- Grid store is cleared then repopulated from the cloned entries
  (`session-snapshot.ts:141-144`), preserving `DirtyChunks` via `cloneGridEntry`
  (`session-snapshot.ts:38-52`).
- `gridWorld.rollupCache.entries.clear()` prevents stale rasters
  (`session-snapshot.ts:145-147`).
- `snapshotCache = null` forces NAV/hash recomputation (`session-snapshot.ts:150`).
- `persistedTranscriptLength` is clamped to the restored transcript length to avoid an
  off-by-one duplication (`session-snapshot.ts:137-140`).
- `idempotency` is reassigned to the pre-batch copy, so entries minted by the failed
  batch are discarded (`session-snapshot.ts:135`).

## Deliberate non-rollback seams (observations, not defects)

- `failureCounts` and `lockedCalls` are made monotonic so a failed batch cannot erase the
  strikes that earn the 3-strike `LIMIT_REACHED` lock (`session-snapshot.ts:122-134`).
- One round is charged after restore so a failing retry is bounded
  (`dispatcher.ts:1728-1735`).

Both are documented in `lat.md/runner-internals.md#Session snapshots and perturbation`.

## Verdict

Stage satisfied: state, transcript, idempotency keys and durable rows roll back together;
the two exceptions are intentional guard bookkeeping.
