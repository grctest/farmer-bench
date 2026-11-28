# Findings and fixes — snapshot watermark

Severity: **High** = cursor corruption/loss on a normal path; **Medium** = reachable edge defect or agent-invisible guarantee; **Low** = performance/defense-in-depth. Evidence labels: all findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 (Medium) — append cursors are not observable through the public tool surface

**Evidence (`source-verified`).** `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (`:111-126`) has exactly one caller, `persistLedgerAndEvents` (`:150-152`). `src/farmbench/engine/observe.ts#buildObservation` has no cursor field; no `get_watermark_status` tool is registered in `src/farmbench/tools/registry/**`. The agent cannot verify "advanced exactly once" from inside a season.

**Fix.** Register a read-only `get_integrity_status` tool returning `{schemaVersion, postingWatermark: readWatermarks(...).postingCount, eventWatermark: ..., lastCommitted: session.lastCommitted}` and add an `integrity` block to `Observation`.

## F2 (Medium) — ledger/event cursors advance only on snapshot-taking commits

**Evidence (`source-verified`).** `src/farmbench/runner/session-commit.ts#commitSessionPhase` (`:84-117`) does not touch ledger/event watermarks; `run-store.ts#commitPhaseImpl` calls `writeSnapshotImpl` only when `takeSnapshot` is true (`:1154-1161`) and `persistLedgerAndEvents` (which calls `writeWatermarks`) is reached only from `writeSnapshotImpl` (`snapshot-storage.ts:68`). In `nightly` mode non-night commits skip cursor advance. `lat.md/runner-internals.md#Concurrency and commit helpers` (`:67`) describes `commitSessionPhase` as owning "commit watermarks" but means day-log/snapshot/transcript checkpoint ids, not the append cursor.

**Fix.** Call `persistLedgerAndEvents` on every `commitPhase` call (outside the snapshot conditional), or rename the doc claim to "checkpoint ids" and document the lag explicitly.

## F3 (Low) — rollback resets cursors to 0 instead of the checkpoint counts

**Evidence (`source-verified`).** `run-store.ts#truncateRunAfterImpl` (`:1061`) executes `UPDATE run_meta SET posting_watermark = 0, event_watermark = 0`; `checkpointRunImpl` (`:1001-1032`) stores only day-log/snapshot/transcript ids. Lossless because inserts are content-addressed with `ON CONFLICT DO NOTHING` (`snapshot-storage.ts:164-178`), but O(n) rescan per rollback, and discarded-suffix evidence rows remain.

**Fix.** Extend `RunCheckpoint` with `postingCount`/`eventCount` captured in `checkpointRunImpl` and restore them in `truncateRunAfterImpl`.

## F4 (Low) — `writeWatermarks` does not check the affected row count

**Evidence (`source-verified`).** `snapshot-storage.ts:135-139` issues `UPDATE run_meta … WHERE run_id = ?` without checking `result.changes`. A missing `run_meta` row silently no-ops the cursor write while rows were appended.

**Fix.** Throw when `result.changes !== 1`.

## Verified working (not findings)

- Append and watermark write share one `db.transaction` (`run-store.ts:1150-1168`), so they cannot drift on a normal commit (`source-verified`).
- `parseSnapshotRow` (`snapshot-storage.ts:328-350`) and `parseHashedRow` (`:233-248`) verify every replay input; timeline ordering is total and deterministic (`source-verified`; `lat.md/runner-internals.md#Replay timelines and perturbation`).
- Rollback/rescan is lossless and duplicate-free because inserts are content-addressed with `ON CONFLICT DO NOTHING` (`source-verified`).
- `tests/unit/persistence/integrity.test.ts:185-241` and `tests/unit/persistence/transcript-evidence.test.ts:94-123` source-specify the contract (`committed-artifact`).

## Now-fixed since the prior audit

None for this lens. Current `run-store.ts`, `snapshot-storage.ts`, `session-commit.ts` and `observe.ts` still exhibit F1–F4; the Nov 28 commits changed `observe.ts` only by adding `capabilities`/`farmPlan`/`lineage`/`trafficableSourceTick`, none of which expose cursors.
