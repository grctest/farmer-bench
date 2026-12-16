# Stage 6 — Persisted read

Question: does `readLatestGridSnapshots` read the newest snapshot, verify hashes and order by field?

## What works

- **source-verified** `persistence/grid-snapshots.ts#readLatestGridSnapshots` (:86-114) finds the
  newest `state_snapshot` for the run (`ORDER BY id DESC LIMIT 1`), reads its `grid_snapshot`
  rows `ORDER BY field_id` (deterministic), decodes canonical JSON, and throws
  `PersistedDataError('INVALID_PERSISTED_DATA')` when the sha256 of the canonical JSON does not
  match `record_hash`.
- **source-verified** the store exposes it as `RunStore.readLatestGridSnapshots` (`run-store.ts:184,603-605`), consumed by the replay CLI (`cli/commands/replay.ts:214,355`) and the grid tool (`tools/registry/grid.ts:174`).

## Gaps

- **Newest-snapshot-only:** `latestGridSnapshotId` ignores whether that snapshot has any grid rows. A phase committed with an empty grid world (guard in stage 5) hides all earlier grid records, so a replay from that snapshot restores nothing.
- The integrity check covers the JSON text, not the raster checksum (that is re-verified later by `assertRestoredGridChecksum`).

## Fix

- `SELECT ... FROM grid_snapshot WHERE run_id = ? ORDER BY snapshot_id DESC LIMIT ...` (or fall back to the newest snapshot id that has grid rows) instead of trusting the latest state snapshot.
