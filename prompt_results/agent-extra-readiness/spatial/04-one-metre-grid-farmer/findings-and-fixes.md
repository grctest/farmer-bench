# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## High

### H1. At 1 m the true cell-mask path is unavailable for fields over ~24.7 acres

- **Where:** `WORK_ORDER_MASK_CELL_CAP = 100_000` (`src/farmbench/engine/scheduler/work-orders.ts:888`); `coverageGridForOrder` returns `null` above it (`work-orders.ts:970`); `advanceWorkOrder` falls back to `permilleBandsForProgress` and emits the cap note (`work-orders.ts:1294-1300`). The live sink is `scheduler/index.ts:1112-1123`.
- **Effect:** since `SPATIAL_DEFAULTS.cellM = 1` (`run-config.ts:89-93`) and a 40-acre field is ~162k cells, most fields never exercise 1 m coverage truth. The cap is a risk control, but it makes the 1 m mask guarantee nominal.
- **Fix:** either raise/replace the cap with a sparse run representation (the run cap of 512 is the real bound), or make the cap field-geometry-aware and document that mask truth is capped. The fallback should state which orders lost the mask.

## Medium

### M1. Mask cap is checked against a synthetic square grid, not field geometry

- **Where:** `coverageGridForOrder(order)` synthesizes `side = sqrt(acres × 4046.86)` (`work-orders.ts:936-960`); the geometry overload exists but live callers pass no `coverageOptions` (`scheduler/index.ts:1112`).
- **Effect:** for long/thin fields the synthetic cell count can differ materially from the real grid, so the cap decision (and the mask raster) can disagree with the actual field.
- **Fix:** pass `field.widthM/lengthM` through `coverageGeometryFromFieldEnabled` on the live scheduler path.

### M2. `spatial.gridEnabled`/`zonesEnabled` are inert

- **Where:** validated at `src/farmbench/engine/state/invariants-advanced-systems.ts:408-409`; no consumer in `src/` besides a comment (`work-orders.ts:1120`). `gridTickEnabled` (`grid-tick.ts:344-350`) ignores them.
- **Effect:** an agent passing `gridEnabled: false` still gets a live grid tick; the flag cannot change physics as its name implies.
- **Fix:** either gate `gridTickEnabled` on the config (and make `false` a real opt-out) or remove the flags from the accepted config so they cannot mislead.

## Low

### L1. Fallback notice is thin and absent from `get_grid_status`

- **Where:** message is a fixed string plus reason (`work-orders.ts:900-913`); `get_grid_status` (`tools/registry/grid.ts`) does not report coverage encoding or fallback.
- **Fix:** include order id, lost chunk count and the active encoding in the notice and the grid status payload.

### L2. `MAX_COVERAGE_COLS` documentation is numerically wrong

- **Where:** `MAX_COVERAGE_COLS = floor(sqrt(100_000)) = 316` (`work-orders.ts:896-897`); `lat.md/scheduler.md#Coverage and zones` describes the failure as "columns exceed `MAX_COVERAGE_COLS` = 100,000".
- **Fix:** correct the doc to 316 and note that run validation now uses the cell cap directly.

### L3. Grid rasters seed from field soil, not zone soils

- **Where:** `allocSoilsForField` (`grid-tick.ts:355-367`) reads `field.soil`; `zoneSoils` is written by zone commits (`crop-zone-commit.ts#writeZonePlots`) and never synced into the rasters.
- **Fix:** seed per-zone rasters from `zoneSoils` when present, and resync on zone commits.
