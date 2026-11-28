# Stage 3 — Commit phase

Does `commitSessionPhase` advance the append cursor exactly once per successful commit?

**What works (`source-verified`).** `src/farmbench/runner/session-commit.ts#commitSessionPhase` (`:84-117`) slices the transcript since `persistedTranscriptLength`, calls `store.commitPhase(...)`, and merges `dayLogId`/`snapshotId`/`transcriptId` into `session.lastCommitted` via `mergeCommittedCheckpoint` (`:61-75`) — monotonic `Math.max`, so retries cannot rewind checkpoint ids.

**What is broken/missing (`source-verified`).** `commitSessionPhase` never touches ledger/event watermarks. `run-store.ts#commitPhaseImpl` calls `writeSnapshotImpl` only when `takeSnapshot` is true (`:1154-1161`), and `persistLedgerAndEvents` (which calls `writeWatermarks`) is reached only from `writeSnapshotImpl` (`snapshot-storage.ts:68`). In `nightly` mode, non-night commits therefore skip cursor advance. `lat.md/runner-internals.md#Concurrency and commit helpers` (`:67`) says `commitSessionPhase` "owns … commit watermarks" — that refers to day-log/snapshot/transcript ids, not the append cursor. See F2.

**Fix.** Run `persistLedgerAndEvents` on every `commitPhase` call (outside the snapshot conditional), or rename the doc claim to "checkpoint ids" and document the lag. See F2 in `findings-and-fixes.md`.
