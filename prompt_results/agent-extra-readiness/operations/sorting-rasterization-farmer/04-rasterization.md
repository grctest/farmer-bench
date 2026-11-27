# Stage 4 — Rasterization

## Question

Does `rasterizeOrderCoverage` at `cellM` 1/5/10 cover exactly the worked prefix, and does each advance recompute the mask rather than append to it?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage and zones:15-17` — coverage masks track which cells/zones are done; `coverageGridForOrder` and `rasterizeOrderCoverage` build masks bounded by `WORK_ORDER_MASK_CELL_CAP`. `#Coverage encoding and zone commits:23` — progress is acres-exact and runs are sorted/non-overlapping. `lat.md/spatial-internals.md#Cell addressing and hashing:13-17` — the canonical cell grid; `#Coverage masks:39-41` — `rasterizePasses` rasterizes passes and `workedFraction` measures worked area. `lat.md/spatial-realism.md#Grid truth:13-17` — 1 m reference grid behind `realism_v1`.

## What works

- `rasterizeOrderCoverage:695-729` builds a **fresh** `Float32Array` of `grid.cells` on every call (line 701) and fills one `cellM` column per zone up to `(pct/100) × grid.heightM` via `coverage.ts#rasterizePasses:30-64`; nothing is appended across calls. `encodeMaskRuns:732-763` then derives `doneRuns` from that mask, merging vertically identical spans.
- Column slices are deterministic and acres-based (`coverageColumnSlices:672-686`); a headland remainder leaves trailing columns unworked.
- Probe `D_RASTER` (5-acre small field so all three resolutions fit the cell cap) shows the worked prefix: half progress → fractions `0.503 / 0.517 / 0.533` at `cellM=1/5/10`, full progress → `1.000/1.000/1.000`; each case encodes a single prefix run. The small quantization variance is the expected `ceil` cell geometry (`grid.ts#createGridRef:63-74`).
- `advanceWorkOrder:866-884` uses the rasterizer whenever `coverageGridForOrder` returns a grid, cross-checks with `workedFraction` (line 876), and keeps `doneAcres` acres-exact — the mask never becomes the progress authority.

## What is broken or missing for an AI agent

- For the shipped 40-acre opening field only `cellM=5/10` actually reach this path; `cellM=1` is dropped by the cell cap before rasterization (stage 6, F3).
- The mask's effect is purely internal: `progressPct` and `doneAcres` do not change when the mask falls back (probe `E_RUNCAP` shows `progressPct=74.990` unchanged), and no production surface reports which encoding was used (F2/F5).
- `coverageGridForOrder`, `rasterizeOrderCoverage`, `encodeMaskRuns` and `workedFraction` are not on the public barrel, so an external verifier cannot reproduce the probe (F8).

## Fix

Expose the read-only mask helpers on `public/engine-operations.ts` and regenerate the API manifest (F8); surface the chosen encoding to the agent (F5); keep the acres-authoritative design — it is correct and should not be changed.

## Evidence citations

`lat.md/scheduler.md#Coverage and zones:15-17`, `#Coverage encoding and zone commits:23`, `lat.md/spatial-internals.md#Cell addressing and hashing`, `#Coverage masks`; `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage:695-729`, `#coverageColumnSlices:672-686`, `#encodeMaskRuns:732-763`, `#advanceWorkOrder:866-884`; `src/farmbench/engine/spatial/coverage.ts#rasterizePasses:30-64`, `#workedFraction:92-99`; `src/farmbench/engine/spatial/grid.ts#createGridRef:45-79`; probe `D_RASTER`. Findings F3, F5, F8.
