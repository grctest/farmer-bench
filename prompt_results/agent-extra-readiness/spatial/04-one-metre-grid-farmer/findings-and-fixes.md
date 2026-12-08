# Findings and fixes

Ranked by severity. Every finding cites a source chain; no runtime probe was run.

## High

### P4-H1: 1 m work-order coverage is impossible on the 40-acre opening field
- Severity: High
- Evidence class: source-verified (arithmetic)
- File/symbol: `engine/scheduler/work-orders.ts#coverageGridForOrder` (`:923-959`), `#WORK_ORDER_MASK_CELL_CAP` (`:875`), `scenario.ts:702-707`.
- Re-verified: `WORK_ORDER_MASK_CELL_CAP = 100_000` (`work-orders.ts:875`); `coverageGridForOrder` returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`:956-958`); the opening field is 40 acres at 200 m x 809 m (`scenario.ts:702-707`) (source-verified, arithmetic).
- Why: At `cellM = 1` the synthesized square grid for 40 acres is `ceil(402.3)² = 162,409` cells, above the 100,000 cap, so `coverageGridForOrder` returns `null` and `advanceWorkOrder` uses permille bands (`:1263-1272`). The break-even is ≈24.7 acres. A 1 m coverage mask is therefore never produced for the opening field.
- Exact fix: raise the cap for the mask path (it is a risk control, not a semantic limit) or rasterize only the worked prefix rows per pass instead of a full square grid, so memory scales with worked cells. Add a `cellM`-aware cap and a test at 40 acres.
- Positive regression: a 40-acre zoned order with `cellM: 1` must return a non-null grid and a true cell mask.
- Negative regression: a 10 m order must keep today's `doneRuns` and `doneAcres` bit-identically.

### P4-H2: Work-order coverage cell size defaults to 10 m, decoupled from the field's 1 m grid
- Severity: High
- Evidence class: source-verified
- File/symbol: `engine/scheduler/work-orders.ts:618-622`, `tools/registry-work-order-zones.ts#planForZoneRequest` (`:257-260`), `scenario.ts#buildGridRefForField` (`:511-539`).
- Re-verified: `cellM: input.cellM ?? 10` at `work-orders.ts:619`; `planForZoneRequest` reads `input['cellM'] ?? input['cell_m']` and falls back to 10 (`registry-work-order-zones.ts:257-260`); `buildGridRefForField` defaults the field grid to 1 m (`scenario.ts:517`) (source-verified).
- Why: `coverage.cellM` comes from a caller argument defaulting to 10; nothing derives it from `field.gridRef.cellM` (1). The `cellM` argument is read from raw input but is not a documented schema field an agent would discover. The 1 m grid and the coverage mask therefore use different resolutions by default.
- Exact Fix: default `cellM` to `field.gridRef?.cellM ?? 10` in the work-order creator, and advertise `cellM` in the tool schema with its cap trade-off.
- Positive regression: creating a zoned order without `cellM` on a 1 m field records `coverage.cellM === 1`.
- Negative regression: explicit `cellM: 10` still yields the legacy mask.

## Medium

### P4-M1: Coverage dirty chunks come from a synthetic square, not the field grid
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `work-orders.ts#coverageGridForOrder` (`:933-948`), `grid-tick.ts:1187-1206`.
- Re-verified: the square synthesis is at `work-orders.ts:937-941`; the field-geometry branch is gated on `coverageOptions?.coverageGeometryFromFieldEnabled === true` (`:1216-1218`), and the scheduler passes only `onNote` (`scheduler/index.ts:1039-1050`); `grid-tick.ts:1197-1205` filters persisted ids against the real chunk count (source-verified).
- Why: Without the opt-in `coverageGeometryFromFieldEnabled` flag (`work-orders.ts:1215-1222`), the coverage grid is a square of `sqrt(acres)` metres. Its chunk ids do not correspond to the real 200 × 809 m field's chunks. When `dirtyChunks` is persisted (opt-in), the grid tick filters them against the real chunk count (`grid-tick.ts:1197-1205`) and can mark the wrong chunks.
- Exact fix: pass the real field geometry by default from the scheduler, or map coverage rows/cols to field chunks before persisting.
- Positive regression: persisted dirty chunk ids must all be < `entry.field.grid.chunks` and must cover exactly the worked rows.
- Negative regression: square fallback remains available when geometry is unknown.

### P4-M2: Mask-cap fallback is not reported by the grid observation
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `scheduler/index.ts:1043-1049`, `tools/registry/grid.ts#liveGridSummary` (`:95-130`).
- Re-verified: the `WORK_ORDER_MASK_FALLBACK` effect is pushed at `scheduler/index.ts:1044-1049`; `liveGridSummary` has no `maskFallback` field (`tools/registry/grid.ts:97-130`) (source-verified).
- Why: The fallback is pushed to the effect stream but `get_grid_status` has no `maskFallback` field, so the agent's dedicated grid read does not show the degradation.
- Exact fix: carry a `maskFallback` reason on `order.coverage` and surface it per active order in `liveGridSummary`.
- Positive regression: after a cap hit, `get_grid_status` shows `maskFallback: 'cells_over_cap'`.
- Negative regression: no field when the mask path was used.

### P4-M3: Grid ticks advance moisture but discard nutrient uptake, so N/P/K rasters never change
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `grid-tick.ts#updateDirtyChunks` (`:738-765`), `kernels.ts#nutrientCellTick` (`:134-176`).
- Re-verified: `nutrientCellTick` returns only `uptakeN/P/K`, burn factors and quality (`kernels.ts:110-176`); the tick consumes only `tick.nutrientQuality` and `layers.nitrogenKgHa` has no writer outside allocation/seeding (source-verified).
- Why: `tick.uptakeN/P/K` are computed but not written back; only `moistureMm` is (`:718`). Over 1,460 ticks the nutrient raster is static, so the per-cell burn and nutrient quality cannot evolve.
- Exact fix: subtract uptake from the layers and mark the chunk dirty.
- Positive regression: mean raster N must decline over a season with a growing crop.
- Negative regression: fallow fields keep their pools.

## Low

### [INVALIDATED] P4-L1: `field.gridRef` is typed as `GridRef` but persists a different shape
Reason: there are two distinct interfaces with the same name - `state/realism-contracts.ts:58-67` declares the persisted shape (`widthCells`, `heightCells`, `chunkCells`, `originEastingM`, `originNorthingM`) and `spatial/grid.ts:23-43` declares the live geometry; `field-state.ts:27,162` and `scenario.ts:30,511-539` consistently use the persisted one, and `invariants-advanced-systems.ts:316-329` validates it - so no cast hides a mismatch.
- Severity: Low
- Evidence class: source-verified
- File/symbol: `state/field-state.ts:162`, `spatial/grid.ts#GridRef` (`:23-43`), `scenario.ts#buildGridRefForField` (`:530-538`), `invariants-advanced-systems.ts:316-329`.
- Why: The persisted object has `widthCells`, `heightCells`, `chunkCells`, `originEastingM`, `originNorthingM`; the `GridRef` type declares `cols`, `rows`, `cells`, `chunks`, `widthM`, `heightM`. Casts hide the mismatch, and any future read of `field.gridRef.cols` compiles but is `undefined` at runtime.
- Exact fix: define a separate `PersistedGridRef` type for `field.gridRef` and use `GridRef` only for the live geometry.
- Positive regression: type-check fails if a persisted field is read as `GridRef`.
- Negative regression: no runtime change.

### P4-L2: `gridTickEnabled` has no ruleset gate despite docs and comments claiming one
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#gridTickEnabled` (`:328-332`), `spatial-realism.md:5`, `grid-tick.ts:12-17`, `state/advanced-systems-state.ts:15`.
- Re-verified: `gridTickEnabled` checks only `field.gridRef !== undefined && field.zones !== undefined` (`grid-tick.ts:328-332`); `RulesetId = 'realism_v1'` (`advanced-systems-state.ts:15`); `lat.md/spatial-realism.md:5` still says it returns false for `standard` (source-verified).
- Why: The predicate checks only field presence; `RulesetId` is `'realism_v1'` only and the `standard` mode no longer exists. Stale documentation.
- Exact fix: remove the `standard` clause from docs/comments; describe the field-presence gate.
- Positive regression: doc matches code.
- Negative regression: none.

### P4-L3: `scheduler.md` says `MAX_COVERAGE_COLS` is 100,000; the code computes 316
- Severity: Low
- Evidence class: source-verified
- File/symbol: `lat.md/scheduler.md:33`, `work-orders.ts#MAX_COVERAGE_COLS` (`:883-885`), `:1410`.
- Re-verified: `MAX_COVERAGE_COLS = Math.floor(Math.sqrt(100_000)) = 316` (`work-orders.ts:883-885`); `lat.md/scheduler.md:33` still says `MAX_COVERAGE_COLS = 100,000` (source-verified).
- Why: `MAX_COVERAGE_COLS = floor(sqrt(100000)) = 316`. The doc conflates it with the cell cap. Run validation checks `run.c1 > WORK_ORDER_MASK_CELL_CAP` (`:1410`), not `MAX_COVERAGE_COLS`.
- Exact fix: correct the doc to say column coordinates are bounded by the cell cap, and that `MAX_COVERAGE_COLS` is a legacy permille reference.
- Positive regression: doc matches the constants.
- Negative regression: none.

## Enhancement pass summary

| Disposition | Findings |
| --- | --- |
| Confirmed | P4-H1, P4-H2, P4-M1, P4-M2, P4-M3, P4-L2, P4-L3 |
| Corrected | none |
| Invalidated | P4-L1 (two distinct `GridRef` interfaces, not a shape mismatch) |
| Superseded | none |
| Needs-runtime | none |
| New | none |

Fix assessments: P4-H1 valid (raising the cap alone would allocate ~0.62 MB per 1 m mask at 40 acres - 162,409 Float32 cells - acceptable against the 256 MB grid cap, but the prefix-row alternative is the better memory fix). P4-H2 valid. P4-M1 valid. P4-M2 valid. P4-M3 valid and must be coordinated with P2-H2's zone-to-grid sync so nutrient truth has one writer. P4-L2 valid (doc-only). P4-L3 valid (doc-only).
