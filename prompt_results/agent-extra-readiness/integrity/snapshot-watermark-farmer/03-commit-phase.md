# Stage 3 - Commit phase

Trace `commitSessionPhase`; does it advance the cursor exactly once per successful commit?

## What works

`commitSessionPhase` (`src/farmbench/runner/session-commit.ts:84-117`):

1. returns early when the session has no persistence (`:92`);
2. slices the transcript from `persistedTranscriptLength` (`:93`);
3. calls `store.commitPhase(...)` (`:94-103`), which is one SQLite transaction (`run-store.ts:1192-1202`) covering the day log, the snapshot (and with it the ledger/event append and watermark write), the transcript slice and retention pruning;
4. only after the transaction succeeds, merges the returned checkpoint ids (`:104-107`) and advances `persistedTranscriptLength` (`:108`);
5. trims the in-memory transcript tail to `MAX_TRANSCRIPT_ENTRIES` and adjusts the persisted length by the same drop (`:109-116`).

Retries are safe: `appendDayLogImpl` reuses an identical existing day-log row (`run-store.ts:1223-1236`), `writeSnapshotImpl` reuses a snapshot with the same `(run_id, tick, state_hash)`, and `persistLedgerAndEvents` skips rows already at or below the watermark. The checkpoint merge uses `Math.max`, so a stale retry cannot move it backwards.

Callers: `advanceSessionPhase` (`phase-advance.ts:162-174`) and `persistReflectionResolution` (`phase-advance.ts:204-225`).

## What is missing

- `W-03` (Low): the transcript append (`appendTranscriptEntriesImpl`, `run-store.ts:1018-1040`) has no dedupe, unlike the day log and snapshot writes. A commit retried after a crash that happened *after* the DB transaction but *before* `persistedTranscriptLength` advanced would append the slice twice. In-process retries restore the length from the session snapshot (`session-snapshot.ts:137-138`) and truncate durable rows, so the window is crash-only.

## Exact fix

Add a natural key or a persisted transcript watermark to the append (or record the committed transcript id before returning and skip rows at or below it on retry).

## Verdict

Functional: exactly once per successful commit in-process.
