# Findings and fixes

Ranked by severity. Every finding cites a source chain; no runtime probe was run.

## Medium

### P3-M1: `driftExposure01` is consumed by a spray kernel that has no live writer
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/weather-field.ts#cellDelta` (`:284-288`), `spatial/grid-tick.ts#updateDirtyChunks` (`:783-794`), `spatial/kernels.ts#sprayDepositCell` (`:201`).
- Re-verified: `driftRetention: 1 - delta.driftExposure01` at `grid-tick.ts:788` and `:826`; the only `sprayDeposit` writers in `src/farmbench` are `grid-tick.ts:790` and `:866` (reserved kernels), both seeded from the same layer (source-verified).
- Why: The delta is passed as `driftRetention: 1 - driftExposure01`, but `layers.sprayDeposit` is only ever written by the tick from its own previous value (initial 0) or by the reserved-kernel patch. No tool writes the raster, so drift cannot change any spray outcome. The prompt's claim that it has no consumer is false; the effective problem is that its consumer is inert.
- Exact fix: have the zone spray commit write the per-zone deposit into the grid `sprayDeposit` raster for the worked cells (after the P1-H1 sync), so drift retention actually multiplies a real deposit.
- Positive regression: on a high-drift day, the same spray order must produce a lower deposit and higher tissue damage in the downwind cells.
- Negative regression: zero drift must reproduce the current deposit.

### P3-M2: Per-cell temperature never reaches crop development
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#updateDirtyChunks` (`:766-772`, `:807-875`), `layers.ts#LAYER_NAMES` (`:40-59`).
- Re-verified: `gddTick` is passed to `accumulateQualityTick` (`:798-806`) and to the reserved-kernel input (`:821`); `layers.gddAccum` is written only in the reserved-kernel patch loop (`:865`) (source-verified).
- Why: `gddTick` is only used as a quality weight; the `gddAccum` layer is advanced only under `enableReservedKernels`. Crop phenology reads field-level weather elsewhere. Per-cell weather therefore changes quality but not growth timing.
- Exact fix: accumulate `gddTick` into `layers.gddAccum` unconditionally and have the zone crop advance consume the zone mean GDD.
- Positive regression: a warmer cell must show a higher accumulated GDD than a cooler cell after the same number of ticks.
- Negative regression: uniform input must match the scalar GDD within `CELL_EPSILON`.

### P3-M3: Per-cell weather deltas and `nutrientQByZone` are not exposed to the agent
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#GridFieldStats` (`:184-197`), `tools/registry/grid.ts#liveGridSummary` (`:95-120`), `engine/observe.ts#buildObservation`.
- Re-verified: `GridFieldStats.nutrientQByZone` exists (`grid-tick.ts:194`) but `liveGridSummary` emits only `qDayByZone` (`tools/registry/grid.ts:118`); a `gridQuality` grep finds no match in `observe.ts` (source-verified).
- Why: The stats carry `nutrientQByZone` and the LOD warning, but `get_grid_status` surfaces only `qDayByZone`, and `buildObservation` has no grid-quality section. The agent cannot see the outcome of per-cell weather.
- Exact fix: add `nutrientQByZone` to the `lod` block and add a briefing line summarising per-zone `qDay` when `gridQuality` changed since the last day.
- Positive regression: tool/briefing output contains both maps after a Night close.
- Negative regression: payload stays under the 25-row cap.

## Low

### P3-L1: `standardCellWeatherFor` has no live caller
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/weather-field.ts#standardCellWeatherFor` (`:347`), `validity/authority-map.ts:111-116`.
- Re-verified: the only non-definition references are the authority-map entry (`validity/authority-map.ts:111-116`); no engine or tool call site exists (source-verified).
- Why: A published helper with no engine caller. The authority map already documents it as advisory/test-only.
- Exact fix: delete it, or fold its profile handling into `cellDelta` so one path exists.
- Positive regression: no engine reference remains.
- Negative regression: tests that use it are migrated, not silently deleted.

### P3-L2: Docs describe `cellWeatherInputs` as separate from the live path
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/weather-field.ts:11-13`, `:183-186`, `spatial/grid-tick.ts:701`.
- Re-verified: `cellWeatherInputs` is called at `grid-tick.ts:701`; the header at `weather-field.ts:11-13` describes it as the live helper; `standardCellWeatherFor` still exists at `:347` (source-verified).
- Why: The header says one thing ("live helper") and the prompt/audit premise says unwired. The code is unambiguous: it is live. The comment at `:183-186` also says "There is no separate legacy field-level path", while `standardCellWeatherFor` still exists.
- Exact fix: keep the accurate statement that `cellWeatherInputs` is the live converter and mark `standardCellWeatherFor` explicitly test-only in the header.
- Positive regression: doc matches `grep`.
- Negative regression: none.

## New findings (enhancement pass)

### NEW-01: Frost stress reads field-level soil temperature, so the per-cell temperature delta cannot change frost damage
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#updateDirtyChunks` (`:648`, `:723-730`), `spatial/weather-field.ts#cellDelta` (`:228-232`).
- Why: `thermalQuality` is the min of heat stress on the per-cell `cellInputs.tMaxC` and frost stress on `soilTempC`, which is the scalar `field.soil.temperatureC` (`:648`). The per-cell `tempDeltaC` - which already includes `frostPocketOffsetC` (`weather-field.ts:228-232`) - only reaches `cellWeatherInputs`' `tMinC`/`tMaxC`, never the frost leg. A frost pocket or a cold cell therefore has no per-cell quality effect.
- Exact fix: pass a per-cell soil temperature (field soil temperature plus `delta.tempDeltaC`, or a dedicated soil-temperature layer) into `frostStressFactor`.
- Positive regression: with identical field soil temperature, a frost-pocket cell must show lower thermal quality than a non-pocket cell.
- Negative regression: uniform temperature must reproduce today's thermal quality exactly.

## Enhancement pass summary

| Disposition | Findings |
| --- | --- |
| Confirmed | P3-M1, P3-M2, P3-M3, P3-L1, P3-L2 |
| Corrected | none |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01 |

Fix assessments: P3-M1 valid (but depends on the P1-H1/P2-H2 zone-to-grid sync - applying it without that sync leaves the deposit writer missing). P3-M2 valid. P3-M3 valid. P3-L1 valid. P3-L2 valid but Low - it is a documentation-accuracy fix only.
