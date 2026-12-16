# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see grid snapshot ids, checksums and a replay path through the public tool surface?

## What works

- **source-verified** the grid observability tool (`tools/registry/grid.ts:160-200`) exposes the persisted snapshot status: snapshot id, per-field layers and dirty chunk ids (`gridSnapshotStatus`/`getGridStatus`, `persistence/grid-snapshots.ts:140-161`), plus live checksum, LOD and rollup stats from the grid world.
- **source-verified** the live grid checksum (`gridLiveChecksum`) and the persisted record checksums are both readable through that tool, so the agent can compare them.

## Gaps

- There is no agent-facing replay/restore action: restoration lives in the CLI (`cli/commands/replay.ts`) and in session creation options (`dispatcher.ts:433`). An agent playing through tools cannot restore persisted rasters.
- The tool shows dirty-chunk counts, not the rasters or the delta payload.

## Fix

- Add a read-only `get_grid_snapshot` (checksum, delta stats, layer list) and, if agent-driven replay is intended, a guarded `restore_grid_from_snapshot` action.
