# Persisted read

## Question

Drive `readLatestGridSnapshots`; does it read the newest snapshot, verify hashes and order by field?

## Contracts (docs)

- [lat.md/persistence-formats.md#Grid snapshots](../../../../lat.md/persistence-formats.md) — `readLatestGridSnapshots` rejects a hash mismatch with `PersistedDataError`; `restoreGridSnapshotsForReplay` rebuilds rasters through `restoreFieldGrid` + `decodeFieldDelta` and returns `gridLiveChecksum`; `getGridStatus` exposes deltas as dirty chunk ids.
- [lat.md/tool-plumbing.md#get_grid_status entry](../../../../lat.md/tool-plumbing.md) — the agent-facing read overlays persisted snapshot id, layer and dirty chunk ids.

## Live caller chain

- `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots` (L86): `latestGridSnapshotId` selects `state_snapshot ... ORDER BY id DESC LIMIT 1`, then `SELECT seed, record_json, record_hash FROM grid_snapshot WHERE snapshot_id = ? ORDER BY field_id`, then re-computes `sha256HexUtf8(canonicalStringify(persisted))` and throws `PersistedDataError('INVALID_PERSISTED_DATA')` on mismatch.
- Callers: `src/farmbench/persistence/run-store.ts` L658 (`RunStore.readLatestGridSnapshots`); `src/farmbench/tools/registry/grid.ts` L175 (`get_grid_status`); `src/farmbench/cli/commands/replay.ts` L224, L365, L519; `src/_elysia/app/src/sessions/manager.ts` L888, L1973.
- `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (L228) loops the newest records, calls `restoreFieldGrid`, `decodeFieldDelta`, `assertRestoredGridChecksum`, and returns one whole-world `gridLiveChecksum`.
- `#getGridStatus` / `#gridSnapshotStatus` (L133/L161) is called by `get_grid_status` and by the CLI.

## Fixed-seed probe

`probes/probe-04-sqlite.seed1.ts` (output `probe-04-sqlite.seed1.out`), `seed = "1"`:

| Check | Result |
|---|---|
| Newest snapshot read | `{ id: 5, tick: 4 }` |
| Returned record | `F-001`, `kind: grid-chunk-delta-v1`, 18 deltas, 0 dirty chunks at night close |
| Tampered `record_json` | throws `grid snapshot record hash does not match its stored digest` |
| Synthetic second field `F-000` on the same snapshot | returned order is `["F-000", "F-001"]` (ORDER BY field_id) |
| `restoreGridSnapshotsForReplay` checksum | `c0730ab2`, equals `gridLiveChecksum(session.gridWorld)` at tick 4 |
| `verifiedChecksums.F-001` | `c716e28d` (recomputed `checksumV2` after delta overlay) |

## What works

- Latest snapshot selection, `ORDER BY field_id`, SHA-256 record-hash verification and delta re-checksum all behave as documented.
- The whole-world replay checksum matches the live session at the same tick.

## What is broken or missing

- **Only the newest snapshot is readable (F-06).** There is no helper that returns grid records for a specific state snapshot id, even though `grid_snapshot` rows exist per snapshot (probe 4: 4 rows over snapshot ids 2..5). `readLatestGridSnapshots` always picks the newest `state_snapshot.id`, so an agent/operator cannot restore rasters for an earlier persisted frame.
  Fix: add `readGridSnapshotsForSnapshot(db, runId, snapshotId)` (or have `readSnapshotStates` return the snapshot id) and use it from replay.
- `get_grid_status` only shows snapshot truth when `db` + `runId` are in the tool context, i.e. only for persisted sessions.
