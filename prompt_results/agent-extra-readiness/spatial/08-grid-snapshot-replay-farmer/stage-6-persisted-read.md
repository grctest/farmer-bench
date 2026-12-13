# Stage 6 — Persisted read

Question: drive `readLatestGridSnapshots`; does it read the newest snapshot, verify hashes and order by field?

## Source evidence

`readLatestGridSnapshots(db, runId)` (`src/farmbench/persistence/grid-snapshots.ts:86-124`):

1. `latestGridSnapshotId` selects `MAX(id)` from `state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1`; returns `[]` if none.
2. Selects `seed, record_json, record_hash` from `grid_snapshot WHERE snapshot_id = ? ORDER BY field_id`.
3. Decodes each JSON through `decodeJsonArtifact` (typed error on bad JSON) and recomputes `sha256HexUtf8(canonicalStringify(persisted))`; throws `PersistedDataError('INVALID_PERSISTED_DATA', ...)` on mismatch.

So it reads the newest snapshot, orders deterministically by field id, and verifies each record's hash.

## What is missing

- The `ORDER BY field_id` is inside the SQL, and the returned array preserves it, but no consumer sorts again; a different SQLite collation would not apply (field_id is text, default BINARY, deterministic).
- If the newest state snapshot has no grid rows, the function returns `[]` silently. A caller cannot distinguish "this run has no grid" from "grid rows were lost". That is the main robustness gap: replay would proceed without grid rather than fail.

## Assessment

Reads and hash verification are correct; the empty-set ambiguity is a real but low-probability issue.

Runtime behavior: **not re-probed**.
