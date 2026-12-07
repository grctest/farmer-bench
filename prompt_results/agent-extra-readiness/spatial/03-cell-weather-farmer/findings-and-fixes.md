# Findings and fixes

Ranked by severity. Every finding cites a source chain; no runtime probe was run.

## Medium

### P3-M1: `driftExposure01` is consumed by a spray kernel that has no live writer
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/weather-field.ts#cellDelta` (`:284-288`), `spatial/grid-tick.ts#updateDirtyChunks` (`:783-794`), `spatial/kernels.ts#sprayDepositCell` (`:201`).
- Why: The delta is passed as `driftRetention: 1 - driftExposure01`, but `layers.sprayDeposit` is only ever written by the tick from its own previous value (initial 0) or by the reserved-kernel patch. No tool writes the raster, so drift cannot change any spray outcome. The prompt's claim that it has no consumer is false; the effective problem is that its consumer is inert.
- Exact fix: have the zone spray commit write the per-zone deposit into the grid `sprayDeposit` raster for the worked cells (after the P1-H1 sync), so drift retention actually multiplies a real deposit.
- Positive regression: on a high-drift day, the same spray order must produce a lower deposit and higher tissue damage in the downwind cells.
- Negative regression: zero drift must reproduce the current deposit.

### P3-M2: Per-cell temperature never reaches crop development
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#updateDirtyChunks` (`:766-772`, `:807-875`), `layers.ts#LAYER_NAMES` (`:40-59`).
- Why: `gddTick` is only used as a quality weight; the `gddAccum` layer is advanced only under `enableReservedKernels`. Crop phenology reads field-level weather elsewhere. Per-cell weather therefore changes quality but not growth timing.
- Exact fix: accumulate `gddTick` into `layers.gddAccum` unconditionally and have the zone crop advance consume the zone mean GDD.
- Positive regression: a warmer cell must show a higher accumulated GDD than a cooler cell after the same number of ticks.
- Negative regression: uniform input must match the scalar GDD within `CELL_EPSILON`.

### P3-M3: Per-cell weather deltas and `nutrientQByZone` are not exposed to the agent
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#GridFieldStats` (`:184-197`), `tools/registry/grid.ts#liveGridSummary` (`:95-120`), `engine/observe.ts#buildObservation`.
- Why: The stats carry `nutrientQByZone` and the LOD warning, but `get_grid_status` surfaces only `qDayByZone`, and `buildObservation` has no grid-quality section. The agent cannot see the outcome of per-cell weather.
- Exact fix: add `nutrientQByZone` to the `lod` block and add a briefing line summarising per-zone `qDay` when `gridQuality` changed since the last day.
- Positive regression: tool/briefing output contains both maps after a Night close.
- Negative regression: payload stays under the 25-row cap.

## Low

### P3-L1: `standardCellWeatherFor` has no live caller
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/weather-field.ts#standardCellWeatherFor` (`:347`), `validity/authority-map.ts:111-116`.
- Why: A published helper with no engine caller. The authority map already documents it as advisory/test-only.
- Exact fix: delete it, or fold its profile handling into `cellDelta` so one path exists.
- Positive regression: no engine reference remains.
- Negative regression: tests that use it are migrated, not silently deleted.

### P3-L2: Docs describe `cellWeatherInputs` as separate from the live path
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/weather-field.ts:11-13`, `:183-186`, `spatial/grid-tick.ts:701`.
- Why: The header says one thing ("live helper") and the prompt/audit premise says unwired. The code is unambiguous: it is live. The comment at `:183-186` also says "There is no separate legacy field-level path", while `standardCellWeatherFor` still exists.
- Exact fix: keep the accurate statement that `cellWeatherInputs` is the live converter and mark `standardCellWeatherFor` explicitly test-only in the header.
- Positive regression: doc matches `grep`.
- Negative regression: none.
