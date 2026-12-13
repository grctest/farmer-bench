# IP-7: death around the in-memory batch rollback and its durable truncate

This is the in-memory rollback probe the brief asks to distinguish from a
crash-consistent journal replay.

## Interruption point

A multi-call agent batch fails part-way. `invokeToolBatch` restores a
`SessionMutableSnapshot` and, when the session has persistence, calls
`truncateRunAfter` to delete the batch's committed rows. The process dies
between the restore and the next successful commit, or between the truncate and
the re-commit.

## What the design intends

`src/farmbench/runner/session-snapshot.ts:151-159`: "Rolled-back state may be
shorter than the persisted arrays; resetting the watermark forces the next
commit to rescan (idempotent inserts)." `lat.md/persistence.md`: ledger/event
rows "are intentionally retained: re-committed runs converge instead of
duplicating".

## What the source does

- Batch snapshot/restore: `dispatcher.ts:1718-1720` captures; `1748` restores on
  a failed call. `restoreSessionMutable` (`session-snapshot.ts:102-160`)
  restores run state, grid store, transcript and the checkpoint, then truncates.
- `truncateRunAfterImpl` (`run-store.ts:1077-1124`) deletes day logs,
  snapshots, transcripts, tasks, memory and grid rows after the checkpoint and
  resets posting/event watermarks to 0 (1102-1104, 1114). Ledger and event rows
  are deliberately kept.
- Checkpoint merging: `mergeCommittedCheckpoint` (`session-commit.ts:62-75`)
  takes the per-field maximum of the current and newly committed ids.
- Re-commit: the restored state has the old `nextPostingSequence`
  (`ledger.ts:146-256`), so the same deterministic pass mints the same posting
  ids; the content-addressed insert is a no-op if the content matches, and
  `persistLedgerAndEvents` throws when it does not (`snapshot-storage.ts:190-201`,
  `209-220`).

## Source-derived state changes

- Kill after truncate: the store is back at the checkpoint; ledger/event rows
  of the deleted phase survive with watermarks 0, so the next commit rescans
  from index 0 and converges by id/payload.
- Kill before re-commit, then a *different* agent decision that reuses the same
  posting sequence ids with different amounts: the payload-equality guard
  throws and the run cannot continue (fail-closed, but unrecoverable without
  operator intervention).
- Checkpoint arithmetic edge: after a truncate, a re-commit can dedupe into an
  *older* snapshot id than the checkpoint's `snapshotId`; the `Math.max` merge
  keeps the larger, stale id. A later truncate would then delete day-log and
  transcript rows above it while keeping the snapshot row they belong to
  (different row types compared against one checkpoint). **LOW-3**.

## Rejection codes

- `Error('ledger posting POST-... changed after commit')` /
  `Error('event E-... changed after commit')`.
- `ROW_HASH_MISMATCH` on read if a retained row's payload was changed.
- No typed code for the stale-checkpoint case; it surfaces later as an
  `INVALID_PERSISTED_DATA` invariant failure or a missing day log.

## Score effects

A failed batch does not change the score: the rollback restores the pre-batch
state, and scoring reads only committed snapshots. The unrecoverable-guard case
means no score at all for that run.

## Verdict

The rollback is a live-process mechanism, not a crash-recovery journal. Its
durable half (truncate + content-addressed convergence) is sound for identical
re-execution; the two edge defects are **LOW-3** and the MED-1 family
(no intent record).

Runtime behavior not re-probed.
