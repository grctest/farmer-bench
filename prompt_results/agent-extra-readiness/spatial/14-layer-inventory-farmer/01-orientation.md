# Stage 1 — Orientation

Under a fixed seed the agent must see the declared layer/channel inventory before acting.

## What works

Docs enumerate the inventory: `lat.md/spatial-realism.md#Grid truth` names 18 SoA layers plus six running-day accumulators, and states that only N/P/K, moisture and compaction are advanced while the rest are "reserved storage". `LAYER_NAMES` (`src/farmbench/engine/spatial/layers.ts:36`) and `QUALITY_CHANNELS` (`:23`) are the authoritative lists; `[runtime-probed]` a live world allocates all 18 + 6 arrays.

## What is broken or missing for an AI agent

The in-run tool surface does not project the inventory: `get_grid_status` (`src/farmbench/tools/registry/grid.ts:78`, registered at `tools/registry.ts:126`) returns geometry, work orders, a moisture-only `liveGrid` and per-layer persisted `snapshotLayers`; no layer/channel list is offered to the agent. The prompt cites `tools/registry/observability.ts` for this tool, but the live definition is in `tools/registry/grid.ts`.

## How to fix it

Add an `inventory: LAYER_NAMES` and `qualityChannels: QUALITY_CHANNELS` field to the `get_grid_status` data row (paginated), sourced from the two constants; keep the existing `liveGrid` summary for compactness.

## Evidence

[source-verified] `lat.md/spatial-realism.md:15-21`; `src/farmbench/engine/spatial/layers.ts:23-58`; `src/farmbench/tools/registry/grid.ts:78-184`. [runtime-probed] harness `allLayersAllocated=true`, `allRunningChannelsAllocated=true`, `layerCount=18`, `qualityChannelCount=6`.
