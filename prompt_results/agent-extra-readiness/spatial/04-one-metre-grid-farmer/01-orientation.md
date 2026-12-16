# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see whether a grid exists, its cell size and its ruleset gating before it relies on cell data?

## What works

- **source-verified** the grid observability tool (`tools/registry/grid.ts`, `get_grid_status`-style entries) reports `cellM`, live and stored checksums, moisture means per field and zone, `lastNightClosed`, LOD ladder/degraded warning/memory estimate, rollup-cache stats and persisted grid snapshots (`liveGridSummary`, grid.ts:60-110).
- **source-verified** `get_zone_detail` publishes grid geometry `{ cellM, widthCells, heightCells, totalCells }` (observability.ts:1362-1370).
- **source-verified** `gridTickEnabled` gates on a field carrying both a grid ref and zones (`spatial/grid-tick.ts`), and `run-config.ts#resolveRunConfig` forces `cellM: 1, zonesEnabled: true, gridEnabled: true`.

## Gaps

- The ruleset gating is not stated in the grid status payload; the agent must know that zones + grid ref are required.
- The zone detail's cell rows mislabel all field cells as the requested zone (see the burn-threshold audit), so the orientation read is partly wrong.

## Fix

- Add `enabled`, `requiresZones: true` and the zone strips to the grid status payload, and fix the zone cell listing.
