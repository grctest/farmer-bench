# Stage 6 — Persisted read

`src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:81-109` reads the newest snapshot, verifies its hash, and orders rows by `field_id` (`:88`). `[SOURCE]`

## Behavior

- `latestGridSnapshotId:112-125` selects `ORDER BY id DESC LIMIT 1` from `state_snapshot`.
- Each row's `record_json` is decoded with `decodeJsonArtifact`, then `sha256HexUtf8(canonicalStringify(...))` is compared to `record_hash`; a mismatch throws `PersistedDataError('INVALID_PERSISTED_DATA', ...)` (`:97-107`). `[SOURCE]`
- `gridSnapshotStatus:127-153` flattens the persisted `deltas` into `{fieldId, seed, layer, dirtyChunkIds}`; `getGridStatus` is an alias (`:156`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

After the real commit, `readLatestGridSnapshots` returned one record for `F-001` with 18 deltas and `snapshotId: 2`; `gridSnapshotStatus` reported 18 layer rows with dirty chunk ids. `restoreGridSnapshotsForReplay` restored the world and its checksum matched `gridLiveChecksum(world)`.

## Verdict

PASS — newest-record selection, hash verification, field ordering and live checksum agreement are all verified.
