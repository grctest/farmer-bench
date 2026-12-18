# Stage 6 — Persisted read

**Question:** drive `readLatestGridSnapshots`; does it read the newest snapshot, verify hashes and
order by field?

**Contract from docs.** `lat.md/persistence-formats.md#Grid snapshots` (`:53-57`):
`readLatestGridSnapshots` restores the newest, rejects a hash mismatch with `PersistedDataError`,
records are bound to the newest `state_snapshot` id, and a run with no grid rows returns an empty
array. `getGridStatus` reports dirty chunk ids without decoding rasters.

## What works (source-verified)

- `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots` (`:86-114`) obtains the
  newest snapshot id via `latestGridSnapshotId` (`:117-130`) and queries
  `SELECT seed, record_json, record_hash FROM grid_snapshot WHERE snapshot_id = ? ORDER BY field_id`
  (`:92-94`). Ordering by field is explicit. If there is no snapshot id it returns `[]` (`:91`).
- Each row is decoded through `decodeJsonArtifact(row.record_json, 'grid snapshot record')` (`:102-105`),
  then the canonical JSON is re-hashed with `sha256HexUtf8` and compared to `record_hash`
  (`:106`); a mismatch throws `PersistedDataError('INVALID_PERSISTED_DATA', ...)`
  (`:107-111`). So hash verification is live on the read path.
- It is reached from production callers, not just tests:
  - `src/farmbench/persistence/run-store.ts#readLatestGridSnapshots` (`:603-605`) via the `RunStore`
    interface (`:184`);
  - `src/farmbench/tools/registry/grid.ts:174-177` (`get_grid_status` overlays delta checksums);
  - `src/farmbench/cli/commands/replay.ts:214,355,367` (resume, status, fresh session);
  - `src/_elysia/app/src/sessions/manager.ts:706,1714` and
    `src/_elysia/app/src/routes/runs.ts:447` (game-mode run detail / replay view).
- `gridSnapshotStatus` (`:133-158`) and its alias `getGridStatus` (`:161`) call
  `readLatestGridSnapshots` and flatten per-layer dirty chunk ids, giving cheap observability as
  documented.

## What is broken or missing for the agent

1. **Newest-snapshot binding can hide grid rows.** `latestGridSnapshotId` (`:117-129`) takes
   `SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1`. It does **not** look
   for the newest snapshot that actually has `grid_snapshot` rows. Any later snapshot written
   without a grid callback — `manager.ts#finalize :1162`, `cli/commands/run.ts :138-151`,
   `validity/performance.ts :628` — or any dedup-reused gridless row
   (`snapshot-storage.ts :82`) becomes the newest snapshot, and the query returns `[]` even though
   earlier snapshots hold perfectly good grid rows. Replay then restores zero fields. In AI-mode
   season attempts the terminal `writeSnapshot` *does* pass `snapshotSessionGrid(session)`
   (`season/attempt.ts:742,802`), so the primary persona path is covered; the defect is on the
   operator/game-mode/scored paths of the same lens.
2. **No agent tool reads the SHA-256 hash.** The agent's `get_grid_status` receives FNV delta
   checksums, not `record_hash`; `readLatestGridSnapshots` verifies the hash internally but does
   not surface it, so the agent cannot see whether verification passed or failed beyond the tool
   throwing `HARNESS_ERROR` via `invokeToolCore`'s catch (`dispatcher.ts:1557-1573`).
3. **Context-dependent visibility.** `get_grid_status` returns `snapshotId: null` and no
   `snapshotLayers` when the tool context lacks `db`/`runId` (non-persisted sessions,
   `grid.ts:169-186`; context construction at `dispatcher.ts:1548-1553`). The agent sees
   grid-snapshot truth only in a persisted session.
4. Runtime under `--seed 1` was **not re-probed** (operator constraint).

## Fix

- Change `latestGridSnapshotId` to select the newest `state_snapshot` id that has at least one
  `grid_snapshot` row for the run (e.g. join on `grid_snapshot` or `EXISTS`), falling back to the
  previous snapshot when the newest is gridless. Add the empty-later-snapshot case to the replay
  round-trip test.
- Surface `record_hash` and `checksumV2` through `gridSnapshotStatus` / `get_grid_status` and into
  `buildObservation` so verification is agent-observable.
- Always provide `db`/`runId` to the tool context for persisted sessions (already done in
  `dispatcher.ts`), and document the `null` behavior for direct/non-persisted callers.

## Evidence

source-verified; runtime-probed: none.
