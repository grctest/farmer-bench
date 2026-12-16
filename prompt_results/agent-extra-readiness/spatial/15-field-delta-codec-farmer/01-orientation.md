# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see snapshot ids, checksums and a replay path before it acts?

## What works

- **source-verified** `get_grid_status` (`tools/registry/grid.ts:160-200`) exposes the persisted snapshot id, per-field layer names and dirty-chunk ids via `gridSnapshotStatus`/`getGridStatus` (`persistence/grid-snapshots.ts:140-161`), plus live/stored checksums.
- **source-verified** `readLatestGridSnapshots` verifies each record's sha256 before returning it, so a checksum mismatch surfaces as `PersistedDataError`.
- **source-verified** the replay path exists as the `farmbench replay` CLI (`cli/commands/replay.ts:214,355`), not as a tool.

## Gaps

- The agent cannot trigger replay through tools, and the status payload does not include per-layer chunk lengths or a decoded preview.

## Fix

- Add a read-only `get_grid_snapshot` returning record hash, layer list, per-layer chunk ids and `gridSnapshotDeltaStats`.
