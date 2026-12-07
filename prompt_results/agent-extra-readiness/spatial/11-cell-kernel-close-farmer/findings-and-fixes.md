# Findings and fixes — 11 cell kernel close

Fixed setup: seed 42, standard diversified farm, 365 days; runtime not re-probed. Each finding
cites a file/symbol pair and its live-caller chain.

## Critical

None.

## High

None.

## Medium

### F11-01 Closed per-zone means are transient in `get_grid_status`
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (`:274-279`,
  overwritten at `:1273`), `src/farmbench/tools/registry/grid.ts#liveGridSummary`
  (`:95, 115-120`)
- **Why:** `qDayByZone` and `fieldQDay` shown by the tool come from the module-global
  `lastStats`. Every `applyGridTickToState` call replaces it. After the Morning tick the values
  become `{}` / `1` (`grid-tick.ts:1263`), so the agent can only see the Night close during the
  first phase after Night. The durable truth lives in `state.gridQuality`, which the tool does
  not read for this display.
- **Exact fix:** read `state.gridQuality.fields[field.id]` in `liveGridSummary` for
  `qDayByZone`/`fieldQDay` (falling back to stats), and/or keep per-world last-Night stats on
  `GridWorld` instead of a module global.
- **Positive regression scenario:** after a Night close, read `get_grid_status` in Afternoon and
  still see the closed per-zone means.
- **Negative regression scenario:** a field with no `gridQuality` shows `null`/`{}` as today.

## Low

### F11-02 `lastGridTickStats` is process-global, not world-scoped
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts:274-279`
- **Why:** The raster store is world-scoped (`GridWorld`, `:289-300`) but the stats are a single
  module `let`, so concurrent runs in one process share/overwrite each other's diagnostics.
- **Exact fix:** move `lastStats` onto `GridWorld`.
- **Positive regression scenario:** two interleaved worlds each report their own stats.
- **Negative regression scenario:** single-run output unchanged.

### F11-03 `qDayForCell` is exported but has no caller, and uses `1/6` weights
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell`
  (`:1164-1190`)
- **Why:** No live caller (settlement uses `closeDayCell`). Its equal weights differ from
  `DEFAULT_SENSITIVITIES`, so wiring it later would silently change quality.
- **Exact fix:** delete or `@intentional-unwired`-document it; if kept, default to
  `DEFAULT_SENSITIVITIES`.
- **Positive regression scenario:** if wired, it matches `closeDayCell` on the same inputs.
- **Negative regression scenario:** live close unaffected.

### F11-04 `closeDayCell` does not validate that sensitivities sum to 1
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `kernels.ts#closeDayCell` (`:271-303`) vs `qDayForCell` (`:1176-1180`)
- **Why:** The default record sums to 1, but a caller-supplied map is silently accepted.
- **Exact fix:** assert `|Σs − 1| ≤ 1e-6` and throw, mirroring `qDayForCell`.
- **Positive regression scenario:** a bad map throws instead of mis-scaling.
- **Negative regression scenario:** the default map is unchanged.

### F11-05 Zone means mix freshly closed cells with stale clean-chunk `qDay`
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts#closeNightChunks` (`:956-1001`)
- **Why:** Only dirty chunks are closed, but `qDayRollup` averages every zone cell, so cells in
  clean chunks contribute yesterday's `qDay`. Interaction with F11-01 can make a zone mean lag.
- **Exact fix:** document that `qDay` is last-closed-per-cell, or recompute touched zones from
  closed cells only.
- **Positive regression scenario:** an untouched zone keeps its prior mean.
- **Negative regression scenario:** a fully dirty field is unaffected.
