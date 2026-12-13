# Stage 7 — Replay

Question: stop and replay a seeded season from the persisted record; do restored rasters and final stateHash match the uninterrupted run?

## Source evidence for the replay path

- `restoreGridSnapshotsForReplay(db, runId)` (`src/farmbench/persistence/grid-snapshots.ts:228-269`) creates a fresh `GridWorld`, restores each record with `restoreFieldGrid`, re-applies the persisted dirty-chunk deltas with `decodeFieldDelta`, verifies each overlaid raster set with `assertRestoredGridChecksum` (checksumV2 when present), and returns `{ world, checksum: gridLiveChecksum(world), restored, verifiedChecksums, deltaStats }`.
- The CLI `replay` uses it at `src/farmbench/cli/commands/replay.ts:344` and prints the result. The `--resume` path (`:214-240`) instead reads `readLatestGridSnapshots` and passes them into `createSession`, which restores into the session's `GridWorld` (`dispatcher.ts:411-413`), then prints `resumedChecksum`.
- The session continues from the persisted farm state (`store.readSnapshotStates(runId)`), so the next ticks advance the restored world.

## What is broken or missing

- Nothing asserts that `resumedChecksum` equals the live checksum recorded before the run was stopped. The value is printed for an operator to compare; a mismatch does not fail the command (no throw/threshold in source). A replay could diverge and still exit successfully.
- Final `stateHash` equality between the uninterrupted and replayed run is not computed by the replay command (it prints the resumed checksum, not a post-replay hash comparison).
- There is no agent-dispatchable replay tool.
- Runtime confirmation of persisted replay was not performed in this audit (**not re-probed**).

## Assessment

The replay plumbing is real and checksum-verified at restore time, but there is no automated equality verdict on the resumed run. The strongest claim the source supports is "the restored world's checksum is recomputable and printable", not "the replay matches".
