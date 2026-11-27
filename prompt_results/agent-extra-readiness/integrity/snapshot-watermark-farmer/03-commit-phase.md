# Stage 3 — Commit phase

**Design claim.** `lat.md/runner-internals.md#Concurrency and commit helpers`: `commitSessionPhase` "owns transcript slicing, commit watermarks, and grid snapshots"; the prompt asks whether it advances the cursor exactly once per commit.

**Source-verified chain.** `src/farmbench/runner/session-commit.ts#commitSessionPhase` (`:84-117`):
- slices the transcript from `session.persistedTranscriptLength` (`:93`);
- calls `session.persistence.store.commitPhase(runId, day, phase, tick, payload, state, slice, gridSnapshotFactory)` (`:94-103`);
- merges returned row ids into `session.lastCommitted` with `Math.max` (`:62-75`, `:104-107`);
- advances `persistedTranscriptLength` and trims the in-memory tail to `MAX_TRANSCRIPT_ENTRIES` (`:108-116`).

It does **not** touch `posting_watermark`/`event_watermark`. Those are advanced one level down: `run-store.ts#commitPhase` (`:491-514`) → `#commitPhaseImpl` (`:1137-1169`) → `writeSnapshotImpl` (`:1160`) → `persistLedgerAndEvents` (`snapshot-storage.ts:68`) → `writeWatermarks` (`:222-229`). Crucially, `takeSnapshot` is true only in `phase` mode or on tick 0 / `night` / `TICKS_PER_CROP_YEAR` (`run-store.ts:1154-1159`). In `nightly` mode, non-night phase commits do not call `writeSnapshotImpl` and therefore do not advance ledger/event watermarks.

**Live callers of `commitSessionPhase`.** `runner/phase-advance.ts:147,185` (imported at `:22`).

**What works.** Each *snapshot-taking* commit appends new rows and advances the cursor once, inside one transaction. Reflection retries reuse an existing snapshot row by `(run_id, tick, state_hash)` (`snapshot-storage.ts:77-82`) and `ON CONFLICT DO NOTHING` keeps evidence idempotent, so a retry does not double-advance.

**What is broken/missing.** The doc claim that `commitSessionPhase` owns commit watermarks is misleading: its "watermarks" are day-log/snapshot/transcript ids, not the ledger/event append cursors, and the latter can lag behind a phase commit under `nightly` mode. The agent reading `lastCommitted` cannot infer ledger/event cursor position.

**Fix.** Clarify the `lat.md/runner-internals.md` wording; if exactly-once-per-phase is required, move `persistLedgerAndEvents` out of the snapshot-conditional branch in `commitPhaseImpl` so it runs on every `commitPhase` call.

**Evidence class:** source-verified.
