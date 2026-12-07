# Stage 1 - Orientation

Under `--seed 1`, does the agent see snapshot ids, checksums and a replay path before it acts?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status`; `replay` CLI |
| Registration/availability | `tools/registry/grid.ts:138`; `cli/commands/replay.ts` |
| Handler | `gridSnapshotStatus` (`grid-snapshots.ts:133`), `runReplay` |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | reads `grid_snapshot` rows for the newest snapshot |
| Observation/alert | `snapshotId`, per-field `layer`, `dirtyChunkIds`, `deltaChecksum` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/persistence/grid-snapshots.ts#gridSnapshotStatus`; `src/farmbench/cli/commands/replay.ts#runReplay` |
| Evidence class | source-verified |

## Trace

`get_grid_status` returns `snapshotId` and, per field, `snapshotLayers` entries with `layer`, `deltaChecksum` (from the persisted `GridChunkDelta`) and `dirtyChunkIds` (`grid.ts:231-240`). The `replay` command prints `gridStatus`, `restoredFields`, `checksum`, `resumedChecksum` and `resumedMatches` (`replay.ts:343-377`). The replay path is therefore visible and reachable before the agent acts on the persisted record.

Result: **functional**.
