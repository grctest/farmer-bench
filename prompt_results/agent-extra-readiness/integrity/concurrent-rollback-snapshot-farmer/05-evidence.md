# Stage 5 — Evidence

The lens requires proof that restored state equals the pre-batch snapshot except for intentional monotonic counters, with no lost or duplicated transcript lines.

## Evidence standard applied

**No fixed-seed probe was run.** `bun` is not installed in this audit shell (`command -v bun` empty, `/workspace/.tools` absent), so there is no `--seed 1` batch observation to report. Every claim in this folder is a source-level proof instead:

- Transcript equality: `snapshot.transcriptLength` is captured (`session-snapshot.ts:88`) and `session.transcript.length = snapshot.transcriptLength` (`:136`) truncates the tail; `persistedTranscriptLength` is clamped to `min(snapshot, transcriptLength)` (`:137-140`) so the next commit's slice from `commitSessionPhase` (`session-commit.ts:93`) cannot duplicate or skip lines.
- Commit watermark trimming: `commitSessionPhase` drops `length - MAX_TRANSCRIPT_ENTRIES` entries and subtracts the same `drop` from `persistedTranscriptLength` (`session-commit.ts:109-116`).
- Store equality: `restoreSessionMutable` calls `store.truncateRunAfter(runId, checkpoint)` (`session-snapshot.ts:151-155`), and `truncateRunAfterImpl` deletes day-log/snapshot/grid/memory/task/transcript rows by id greater than the checkpoint (`persistence/run-store.ts:1035-1081`) and resets posting/event watermarks (`:1060-1062`). Ledger/event rows are deliberately retained as content-addressed rows (`run-store.ts:150-155`) because retries converge; this is documented, not a silent divergence.
- Invariant gate: `assertStateInvariants` runs on each tick and on persisted reads (`engine/tick.ts:103`, `persistence/snapshot-storage.ts:344`, `engine/facade.ts:185,245,307`), but **not** inside `restoreSessionMutable`, so restored state is only re-validated on the next tick/read.

## Verdict

The in-memory equality contract is source-proven. The durable equality contract fails under contention (F1) and the error evidence leaks (F3); see [findings-and-fixes.md](findings-and-fixes.md).
