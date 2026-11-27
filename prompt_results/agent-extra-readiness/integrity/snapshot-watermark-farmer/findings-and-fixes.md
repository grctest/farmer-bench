# Findings and fixes — snapshot watermark

Severity: **High** = cursor corruption/loss on a normal path; **Medium** = reachable edge defect or agent-invisible guarantee; **Low** = performance/doc drift. All **source-verified**; no runtime probe (bun unavailable).

## F1 (Medium) — append cursors are not observable through the public tool surface

**Evidence.** `readWatermarks` (`snapshot-storage.ts:111-126`) has exactly one caller, `persistLedgerAndEvents` (`:150-152`). `buildObservation` (`observe.ts:2280`) has no cursor field; no `get_watermark_status` tool is registered. The agent cannot verify "advanced exactly once" from inside a season.

**Fix.** Register a read-only `get_integrity_status` tool returning `readSchemaVersion(db)`, `readWatermarks(db, runId)` and `session.lastCommitted`, and add an `integrity` block to `Observation`.

## F2 (Medium) — ledger/event cursors advance only on snapshot-taking commits

**Evidence.** `commitSessionPhase` (`session-commit.ts:84-117`) does not touch ledger/event watermarks; `commitPhaseImpl` calls `writeSnapshotImpl` only when `takeSnapshot` is true (`run-store.ts:1154-1161`). In `nightly` mode non-night commits skip `writeWatermarks` (`snapshot-storage.ts:222-229`). The `lat.md/runner-internals.md` claim that `commitSessionPhase` "owns commit watermarks" refers to day-log/snapshot/transcript ids, not the append cursor.

**Fix.** Run `persistLedgerAndEvents` on every `commitPhase` call (outside the snapshot conditional), or rename the doc claim to "checkpoint ids" and document the lag.

## F3 (Low) — rollback resets cursors to 0 instead of the checkpoint counts

**Evidence.** `truncateRunAfterImpl` (`run-store.ts:1060-1072`) executes `UPDATE run_meta SET posting_watermark = 0, event_watermark = 0`; `checkpointRunImpl` (`:1001-1032`) stores only dayLog/snapshot/transcript ids. Lossless due to `ON CONFLICT DO NOTHING` (`snapshot-storage.ts:164-178`) but O(n) rescan per rollback; discarded-suffix evidence rows remain.

**Fix.** Extend the checkpoint with `postingCount`/`eventCount` and restore them on truncate.

## F4 (Low) — `writeWatermarks` does not check affected row count

**Evidence.** `snapshot-storage.ts:135-139` issues `UPDATE run_meta … WHERE run_id = ?` without checking `result.changes`. A missing `run_meta` row silently no-ops the cursor write.

**Fix.** Throw when `result.changes !== 1`.

## Verified working (not findings)

- Append and watermark write are inside one `db.transaction` (`run-store.ts:1150-1168`), so they cannot drift on a normal commit.
- `parseSnapshotRow` (`snapshot-storage.ts:328-350`) and `parseHashedRow` (`:233-248`) verify every replay input; ordering is total and deterministic (`replay-cursor.ts:237-241`).
- Rollback/rescan is lossless and duplicate-free because inserts are content-addressed with `ON CONFLICT DO NOTHING`.
- `tests/unit/persistence/integrity.test.ts:185-241` and `tests/unit/persistence/transcript-evidence.test.ts:94-123` source-specify the contract.
