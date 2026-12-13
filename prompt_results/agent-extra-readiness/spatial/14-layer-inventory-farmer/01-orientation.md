# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see the declared layer and quality-channel inventory before it acts?

## What the source shows

- There is no tool that lists the layer inventory. `get_grid_status` returns per field: `grid` geometry, `liveGrid` (cellM, checksums, moisture means, zone strips, LOD/cache telemetry), active orders, dirty zone ids, and `snapshotLayers` (`src/farmbench/tools/registry/grid.ts:168-256`).
- `snapshotLayers` names persisted layers (`snapshotId`, `layer`, `deltaChecksum`, `dirtyChunkIds`) from the newest grid snapshot (`registry/grid.ts:195-235` → `src/farmbench/persistence/grid-snapshots.ts:131-160`). That reveals the 18 `LAYER_NAMES` only when a run store is attached; the six quality channels, tick weights and `qDay` never appear.
- The tool description claims "cells page at 25 with dirty-zone highlights" (`registry/grid.ts:146-149`), but no cell values are returned anywhere in the handler (`registry/grid.ts:134-256`) — the `cursor`/`limit` only page field rows.

## Verdict

**FAIL.** The agent cannot see the declared inventory or any per-layer values before acting; at best it sees the names of persisted layers in a snapshot listing. The advertised cell paging does not exist.
