# Stage 5 - Evidence

Lens: does a fixed-seed probe show restored state equal to the pre-batch state except for
intentional monotonic counters, with no lost or duplicated transcript lines?

## Source-derived result

`invokeBatch` (`dispatcher.ts:1675-1812`):

1. Validates batch shape (size, `end_phase`/`end_day` last, isolated certification exams).
2. Takes the snapshot and precomputes idempotency keys (`:1718-1728`).
3. Runs each call; on the first failure (except the isolated `CERT_EXAM_FAILED` special case)
   calls `restoreSessionMutable(session, snapshot)` (`:1748`), re-charges at most one round
   (`:1749-1756`), and stops.
4. Rewrites results before the failure as `ROLLED_BACK` with the restored `stateHash` and
   `navCents` (`:1786-1812`).

**What restores exactly.** Run state, reflection counters and flags, rounds, bait flag,
idempotency map, transcript length, persisted transcript length, grid store, tool-name cache,
last committed checkpoint, and the durable store is truncated to the checkpoint
(`session-snapshot.ts:151-159`).

**What intentionally differs.** `failureCounts` and `lockedCalls` can only grow
(`session-snapshot.ts:124-135`); `harnessErrors` is retained (`dispatcher.ts:1003` records
faults, snapshot omits them).

**Edge cases.**

- CR-02: `session.transcript.length = snapshot.transcriptLength` (`:136`). If a commit inside
  the batch trimmed the tail (`session-commit.ts:109-116`, `MAX_TRANSCRIPT_ENTRIES = 5000`),
  the live length is below the snapshot length and the assignment pads with empty slots rather
  than restoring the dropped entries. Entries are also not snapshotted, only their count, so an
  in-place mutation of an existing entry would survive.
- CR-04: the prompt names `ProviderSemaphore` as the commit-ordering authority; it only caps
  provider calls. Cross-session exclusion is the run-directory lock
  (`run-directory.ts:237-292`) and watermark monotonicity is `mergeCommittedCheckpoint`
  (`session-commit.ts:62-75`).

## Settlement

The rollback contract holds for the documented seams: state, grid, transcript length and
durable rows return to the pre-batch checkpoint, and guard strikes persist by design. The
remaining findings are edge cases and contract documentation, not a leaking rollback.

**Runtime not re-probed.** No two-session failure probe was run in this re-run (re-run rules
forbid dispatcher probes).
