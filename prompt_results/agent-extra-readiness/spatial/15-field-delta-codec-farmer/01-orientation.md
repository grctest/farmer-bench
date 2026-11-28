# Stage 1 — Orientation

Under `--seed 1` the agent should see snapshot ids, checksums and a replay path before acting.

## What works

`gridSnapshotStatus` (`src/farmbench/persistence/grid-snapshots.ts:128-153`) returns `snapshotId` plus per-field `{fieldId, seed, layer, dirtyChunkIds}`; `getGridStatus` (`:156`) is its public alias. `get_grid_status` (`tools/registry/grid.ts:78-184`) surfaces those as `snapshotId` and `snapshotLayers`. Replay is a real CLI path: `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:163-187`) is called from `cli/commands/replay.ts:104`.

## What is broken or missing for an AI agent

No per-layer checksum or delta payload is projected; the only checksum in the tool is the cached field-level one in `liveGridSummary` (`grid.ts:69-73`). A codec mismatch or lost chunk is not visible in the agent pre-action view.

## How to fix it

Add `deltaChecksum` and a per-layer checksum to `snapshotLayers` rows and a `replayAvailable: true` flag sourced from `restoreGridSnapshotsForReplay`.

## Evidence

[source-verified] `grid-snapshots.ts:128-187`; `cli/commands/replay.ts:103-104`; `tools/registry/grid.ts:160-179`. [runtime-probed] harness `gridStatus.snapshotId=1`, 18 field rows, `dirtyChunkIds=[0]`.
