# Findings and fixes (11 — Cell-kernel-close farmer)

Severity counts: **2 high, 3 medium, 2 low**. Source-only audit; runtime not re-probed.

---

## HIGH-1 — Closed `q_day` never reaches zoned settlement

**Evidence.**
- `closeNightChunks` writes `qDay` and `state.gridQuality` (`src/farmbench/engine/spatial/grid-tick.ts:1030-1078`, `1226-1232`).
- `gridQualityFactorFor` (`grid-tick.ts:232-245`) is called only from `src/farmbench/engine/crop-completion-harvest.ts:427`, `src/farmbench/engine/crop-completion.ts:1412` and `src/farmbench/engine/observe-views.ts:2406` — all whole-field paths.
- Zoned settlement is `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` → `settleZonedHarvest` → `harvestZone`; grep finds no `gridQualityFactorFor`/`gridQuality` there.
- Realism fields are always zoned (`lat.md/spatial-realism.md#Field zones`), so the zoned path is the one a `--seed 1` season uses.

**Impact.** The Night close cannot change a harvest lot, grade, yield or NAV on the shipped scenario; it is telemetry only. A metric that cannot change a decision.

**Fix.** In `settleZonedHarvest`/the harvest case of `applyZoneDECommit`, apply `gridQualityFactorFor(state, field.id, zoneId)` to the zone's cumulative quality and biological yield before grading, exactly as the whole-field path does. Add a zone-level explain entry so the number is auditable.

---

## HIGH-2 — Non-cropped Night clears dirty bits without zeroing accumulators

**Evidence.** `src/farmbench/engine/spatial/grid-tick.ts:1243-1244`: `entry.dirty.clearAll()` in the `else` (not cropped) Night branch; no accumulator reset. The close-time reset exists only in `closeNightChunks` (`grid-tick.ts:1048-1057`).

**Impact.** After a harvest (all zone stands gone) the harvest day's M/A/E sums and weights survive. A replant makes the chunks dirty again, and the next Night close blends old samples into the new crop's `q_day` (weighted means include both crops).

**Fix.** Zero `runningDayQ.*`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount` for every chunk whose dirty bit is discarded outside `closeNightChunks` (extract a `discardDirtyChunks(entry)` helper). Cover it with a source-level regression test.

---

## MEDIUM-1 — `qDayForCell` is dead and diverges from the live sensitivities

**Evidence.** `src/farmbench/engine/spatial-nutrients-spray-health.ts:1164-1190` defines it with `sensitivities?.[key] ?? 1 / keys.length`; grep over `src/` and `scripts/` finds no caller (tests import it). The live close uses `DEFAULT_SENSITIVITIES` (`src/farmbench/engine/spatial/kernels.ts:313-320`).

**Impact.** `lat.md/spatial-internals.md#Cell kernels` presents it as part of the quality aggregation; it is an uncalled diagnostic with different weights, so any future wiring would silently change `q_day`.

**Fix.** Delete it, or reimplement it as `closeDayCell(acc, {plain: 1, thermal: ...}, DEFAULT_SENSITIVITIES)` and route the tests through the live kernel.

---

## MEDIUM-2 — Per-tick GDD and nutrient slices assume four accumulating ticks; only three run

**Evidence.** `gddTick = max(0, mean − base) / 4` (`src/farmbench/engine/spatial/grid-tick.ts:832-838`); nutrient demand `totals.* / GRID_TICKS_PER_YEAR` (`grid-tick.ts:786-795`, `144` = 1460). Night returns before `updateDirtyChunks` (`grid-tick.ts:1210-1260`), so M/A/E give 1,095 ticks/year.

**Impact.** `gddAccum`, thermal sum/weight (means unaffected) and nutrient uptake debit run at 75% of the documented annual budget.

**Fix.** Either accumulate at Night too (close after accumulating), or divide by 3 per tick / by `3 × 365` for demand and adjust the docs. Add a source assertion that the per-phase divisors match the number of accumulating phases.

---

## MEDIUM-3 — `get_grid_status` reads module-global tick stats

**Evidence.** `src/farmbench/tools/registry/grid.ts#liveGridSummary` calls `lastGridTickStats()` with no world; `lastGridTickStats` returns `world?.lastStats ?? lastStats` (`src/farmbench/engine/spatial/grid-tick.ts:287-291`).

**Impact.** In a multi-session server, `lod.fieldQDay`, `qDayByZone`, `dirtyClosed` and `lodDegraded` can come from another run's `F-001`. Per-cell quality channels are not exposed at all.

**Fix.** Pass `context.gridWorld` to `lastGridTickStats`; add a bounded per-zone quality readout (means + channel breakdown) to the tool.

---

## LOW-1 — `nutrientQByZone` mixes unsampled cells in as 1

**Evidence.** `src/farmbench/engine/spatial/grid-tick.ts:1008-1019`: cells with zero tick weight contribute `1` to the sum, then the mean divides by all zone cells.

**Impact.** The published nutrient zone mean is inflated on days when only part of a zone was dirty. It is advisory, but it can mislead an agent reading `get_grid_status`.

**Fix.** Weight by sampled cells only, or report `sampledCells` beside the mean.

---

## LOW-2 — Headland cells are closed but never rolled up

**Evidence.** `closeNightChunks` closes every cell of each dirty chunk (`grid-tick.ts:1030-1047`) while `qDayRollup` consumes only zone-strip cells (`grid-tick.ts:1060-1078`).

**Impact.** Wasted work and `qDay` values with no consumer; harmless but misleading if the raster is inspected.

**Fix.** Skip non-zone cells in the close loop, or document that `qDay` is defined field-wide and rollups are zone-scoped.
