# 6 — Persisted read

`readLatestGridSnapshots` reads the newest snapshot's rows, verifies hashes, and orders by field.

- `[SOURCE]` `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:81-109`: resolves the newest `state_snapshot.id` (`latestGridSnapshotId:112-125`), selects `grid_snapshot WHERE snapshot_id = ? ORDER BY field_id`, decodes JSON through `decodeJsonArtifact`, recomputes SHA-256 over canonical JSON and throws `PersistedDataError('INVALID_PERSISTED_DATA', 'grid snapshot record hash does not match its stored digest')` on mismatch.
- `[PROBE]` After commit, `readLatestGridSnapshots` returned 1 record with `fieldId 'F-001'` and `gridStatus.snapshotId:2`. Overwriting `record_hash` with `'bad'` and re-reading threw the documented `PersistedDataError` (`hashTamperRejected:true`).
- `[SOURCE]` `src/farmbench/persistence/run-store.ts:578-579` exposes `readLatestGridSnapshots(runId)` on the store facade; `grid-snapshots.ts:141,173` consumes it for status and replay. `lat.md/persistence-formats.md#Grid snapshots:53-55` matches the implementation.

**Works:** newest-frame reads, hash verification, and field ordering are runtime-proven. **Broken for an agent:** the tool only surfaces dirty chunk ids, not the record hash or raster checksum needed to compare two replays. **Fix:** add `recordHash` and `liveChecksum` to each `snapshotLayers` row in `tools/registry/grid.ts:160-167`.
