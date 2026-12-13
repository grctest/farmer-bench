# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see grid snapshot ids, checksums and a replay path through the public tool surface?

## What works

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries`) reports, when a run store is attached, the persisted snapshot id, per-field/per-layer dirty chunk ids (`getGridStatus` → `gridSnapshotStatus`, `src/farmbench/persistence/grid-snapshots.ts:133-160`) plus the live grid checksum and `liveChecksum` from `gridLiveChecksum`.
- The live entry also carries the archive checksum (`entry.checksum`, refreshed by `refreshChecksum` after Night close) and the last Night-close stamp.
- An operator replay path exists in the CLI: `src/farmbench/cli/commands/replay.ts` reads the latest grid snapshots (`:214`), creates a session with `{ gridSnapshots: records }` (`:231`), and for `run_replay` output also calls `restoreGridSnapshotsForReplay` (`:344`) and reports `resumedChecksum` (`:355`).

## What is missing

- There is no agent tool that replays or restores a persisted grid snapshot. `invokeTool` (`src/farmbench/runner/dispatcher.ts#invokeTool`) has no replay action; replay is an operator CLI command. The agent can read status but cannot replay.
- `get_grid_status` pages at 25 and never dumps rasters (`lat.md/tool-catalog.md#Observation and memory`), so the agent cannot compare raster bytes, only checksums and dirty ids.

## Assessment

Orientation is good for observability and poor for replay action: the agent sees ids/checksums but cannot trigger a restore.

Runtime behavior: **not re-probed**.
