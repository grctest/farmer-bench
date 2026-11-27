# Stage 4 — Raster independence

## Question

Mutate session A's moisture; does session B's raster and checksum stay byte-identical?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 15): rasters hold per-cell layers advanced in dirty chunks; line 17: each run owns its world, so raster truth is never in canonical farm state. `lat.md/spatial-realism.md#Grid snapshots` (line 29) says snapshots carry a checksum over all rasters.

## What works

- **Raster bytes are genuinely isolated.** Probe: after one tick per session, I set `eA.field.layers.moistureMm[0] += 999`. A's cell became `1139.859`; B's stayed `140.859`. B's full-raster digest (`hashCells` over all `LAYER_NAMES`) stayed `b3d52505` before and after; B's first six moisture bytes and `gridMoistureMean` were unchanged. B's tool-reported checksum before and after was identical. The engine-level isolation guarantee holds.
- The mutation path is real state mutation, not a notice: `updateDirtyChunks` writes `layers.moistureMm[cellIndex]` directly (`grid-tick.ts:445-455`) and `markRollupDirty` is called on the owner's cache (529–532).
- Orientation of the raster through the public tool is real: `get_grid_status`'s `liveGrid` carries `moistureMm` and `zoneMoistureMm` from `gridMoistureMean` and `cachedZoneMean` (`observability.ts:433-446`), so an agent can read cell-level truth per session.

## What is broken or missing for an AI agent

- **The tool checksum is stale on M/A/E ticks and therefore hides the divergence.** `applyGridTickToState` deliberately does not refresh the checksum outside Night close/explicit snapshots (`grid-tick.ts:805-808`; Night refresh at 736). Probe: A's moisture cell was `1139.859` and B's `140.859`, yet both sessions reported the *same* checksum `72709aeb`. The agent cannot satisfy the prompt's "checksum stays byte-identical / cross-world leakage observable" contract by calling `get_grid_status` on intermediate ticks — two different rasters look identical.
- **There is no public tool to mutate rasters.** Scanning the registered tool names found only `get_grid_status` (`observability.ts#getGridStatus:453`) for grid truth; `report_grid_outage` (`operations.ts:688`) is a power-grid tool. The +999 mutation in this probe required internal API access (`gridEntryFor(...).field.layers`), so an agent cannot perform stage 4's action through its own tool surface; the guarantee is only verifiable by engine-level probes/tests.
- Only one zone exists on the default `F-001` grid (`zones:1`), so zone-level independence has a narrow surface on the canonical opening.

## Fix

1. Refresh the checksum on dirty writes in `updateDirtyChunks` (`grid-tick.ts:385-533`), or add a read-time digest to `liveGridSummary` (`observability.ts:442-447`) via `hashCells`, so a mutated session reports a different checksum on the next `get_grid_status`.
2. Add a realism-gated debug tool (e.g. `set_grid_cell`) that mutates a named cell/layer in `context.gridWorld` and bumps `context.rollupCache`, so the agent can exercise raster independence end-to-end; gate it out of scoring.
3. Document in `lat.md/spatial-realism.md#Grid truth` that M/A/E checksums are last-Night values until fix 1 lands.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:385-533` (write 455, dirty bump 529), `#applyGridTickToState:805-808`, `#refreshChecksum:360-368`, `#grid-tick.ts#gridMoistureMean:880`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-447`, `#getGridStatus:453`; `isolation-probe.ts` field `rasterIndependence` (`B_digestUnchanged:true`, `toolChecksumsEqual:true`).
