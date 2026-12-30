# 1. Orientation — cellM and the LOD warning in the morning briefing

## What the design says

`lat.md/spatial-realism.md#Grid truth` puts every field on a 1 m raster with a frozen geometry and makes full-grid coarsening bounded by `DEFAULT_MAX_GRID_MB` (256 MB). `lat.md/spatial-internals.md#Level of detail` says the grid tick calls the LOD guard before allocation and emits a `GRID_LOD_DOWNGRADE` notice into the Morning briefing, with `lodBriefingWarning` projected verbatim. `lat.md/tool-domains.md` describes which tools the agent can read; the grid domain exposes `get_grid_status`.

## What the agent actually sees (seed 1)

`probe-01-orientation.seed1.ts`:

- Opening field `F-001`: `acres=40`, `widthM=200`, `lengthM=809`, `gridRef.cellM=1`, `161,800` cells, `52` chunks, estimated **17.9 MB** against the 256 MB cap (`withinCap=true`).
- `listTools()` exposes only `get_grid_status` and `report_grid_outage` for the grid domain. No tool `inputSchema` carries `maxGridMB` or a grid-sizing `cellM`.
- `buildObservation(state, {catalog, seed:'1'})` contains **no** `cellM`, no `gridRef`, no `maxGridMB` and no LOD text (`observationMentions` all false, `notices` empty).
- `get_grid_status` after the first `end_phase` returns `gridRef.cellM=1` and `liveGrid.lod = { ladder:[1,5,10], degraded:false, warning:null, estMB:17.899, cells:161800, chunks:52 }`.

So under seed 1 the agent can see the chosen cellM **only** by calling `get_grid_status`; the morning observation does not state it. A downgrade warning cannot appear on this scenario because the field is far below the cap.

## Works / broken

- **Works:** `get_grid_status` surfaces cellM, cells, chunks, estimate MB, degraded flag and warning timestamp through the public dispatcher (`tools/registry/grid.ts#get_grid_status`, `grid.ts#liveGridSummary`).
- **Broken for the persona:** the agent cannot "size a grid past `DEFAULT_MAX_GRID_MB`". `spatial.cellM` is a run-config value (`run-config.ts#resolveSpatialConfig`); `maxGridMB` is only a per-call engine option (`grid-tick.ts#applyGridTickToState` / `#ensureFieldGrid`). No tool accepts either. Fields acquired mid-run (`registry/leases.ts`, `registry/land-auctions.ts#fieldForParcel`) are built with `widthM`/`lengthM` only and no `gridRef`/`zones`, so `gridTickEnabled` skips them entirely.
- **Missing:** the morning observation never reports the active `cellM` for a healthy grid. The agent has to know to call `get_grid_status`.

## Fix directions

1. Expose an explicit, bounded grid sizing seam on the public surface (for example a `field.gridCellM`/`maxGridMB` argument on a field/grid tool, or a run-profile knob surfaced in the opening orientation), so an agent can actually exercise the documented ladder.
2. `applyGridTickToState` / `applyGridTickToState`-adjacent scenario build should attach `gridRef` + `zones` to fields created by lease/auction tools (or reject the field from spatial runs explicitly), otherwise acquired land silently leaves the grid model.
3. Add a compact `spatial` block to the observation (cellM per field, or per run) so orientation does not depend on remembering `get_grid_status`.

## Evidence

- `probes/probe-01-orientation.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (requires `gridRef` and `zones`)
- `src/farmbench/engine/scenario.ts#attachRealismZonesToField`, `#buildGridRefForField` (only live producer of `gridRef`)
- `src/farmbench/tools/registry/grid.ts#get_grid_status`
