# 02 — Zones, grid truth, and observability tools

**Result: REACHABLE, one stale citation. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/spatial-realism.md#Field zones`, `#Grid truth`: zones and 1 m grid truth are observable; `lat.md/scheduler.md#Coverage and zones`: work orders cover zones.

## Observed implementation

- `src/farmbench/engine/spatial/grid.ts`, `grid-tick.ts`, `layers.ts` — present (grid cell truth, tick integration, layers).
- `src/farmbench/engine/zone-observability.ts`, `engine/realism/zone-nav.ts`, `engine/realism/zone-observation.ts` — present and wired into `phase-controller.ts:12-14`.
- `src/farmbench/tools/registry/observability.ts:1074-1076` — `get_zone_detail` tool definition, cited correctly.
- `src/farmbench/persistence/grid-snapshots.ts:155-156` — `getGridStatus` exported seam documented as the "Public `get_grid_status` seam".
- `src/farmbench/tools/registry/grid.ts:82-84` — the actual `name: 'get_grid_status'` tool registration.

## Stale citation (F-1)

The prompt cites `get_grid_status` under `tools/registry/observability.ts`; a search of that file finds **zero** occurrences. The tool lives in `tools/registry/grid.ts`. The prompt also cites `engine/zone-fanout.ts`, which **does not exist**; zone fan-out logic is distributed across `zone-observability.ts` and the spatial modules. Both are citation drift, not missing functionality.
