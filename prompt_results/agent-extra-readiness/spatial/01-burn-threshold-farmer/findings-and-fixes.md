# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol chain or committed artifact; no runtime probe was run.

## High

### P1-H1: Agent fertilizer/spray passes never reach the nutrient rasters that drive per-cell burn
- Severity: High
- Evidence class: source-verified
- File/symbol: `crop-zone-commit.ts#applyZoneDECommit` (`:191`, `:699-709`), `crop-zone-commit.ts#writeZonePlots` (`:871-886`), `spatial/grid-tick.ts#ensureFieldGrid` (`:415-484`), `spatial/grid-tick.ts#allocSoilsForField` (`:335-346`), `spatial/grid-tick.ts#updateDirtyChunks` (`:738-763`).
- Why: Zone commits write `zoneSoils`. The grid world is seeded once from `field.soil` and returned unchanged thereafter. No code reads `zoneSoils` into the rasters. `nutrientCellTick` therefore evaluates the allocation-seeded N/P/K for the whole season, so an over-application made through a tool cannot trigger the per-cell burn it is supposed to demonstrate.
- Exact fix: in `applyZoneDECommit` (or a Night sync step) write committed zone soil back into the owning grid entry's N/P/K layers for the zone's cell strips, via a new `syncZoneSoilsToGrid(world, seed, field, zones)` in `spatial/grid-tick.ts` that maps `zoneStripsForField` cells to `zoneSoils[zoneId]`, and mark those chunks dirty. Call it from the same place that calls `notifyZoneCommits`.
- Positive regression: integrate a 20-acre field into 2 zones, apply 3x N to one zone, advance to Night; that zone's mean `nutrientQByZone` must fall below the other zone's and `qDayByZone` must differ.
- Negative regression: apply zero fertilizer; `nutrientQByZone` and the grid checksum must be byte-identical to the no-op baseline.

### P1-H2: Per-cell nutrient uptake and burn results are computed and discarded; raster N/P/K never deplete
- Severity: High
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#updateDirtyChunks` (`:740-765`), `spatial/kernels.ts#nutrientCellTick` (`:134-176`).
- Why: `nutrientCellTick` returns `uptakeN/P/K` and burn factors; the tick only reads `tick.nutrientQuality`. It never writes the updated pools back to `layers.nitrogenKgHa` etc. (only `moistureMm` is written at `:718`). Nutrient quality is thus effectively constant and cannot respond to crop demand or applications.
- Exact fix: after the call, subtract the uptake from the layers: `layers.nitrogenKgHa[cellIndex] = Math.max(0, cellNitrogen - tick.uptakeN)` (same for P/K), and mark the chunk dirty so the change persists.
- Positive regression: with demand > 0 over a full year, the mean raster N must decrease monotonically and the nutrient quality must vary across the season.
- Negative regression: with `cropId === null` (no demand), the layers and checksum must be unchanged.

## Medium

### P1-M1: `qDayRollup` mean-dilutes a local burn with neutral unworked cells
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#qDayRollup` (`:1198-1222`), `spatial/grid-tick.ts#closeNightChunks` (`:956-1001`), `spatial/layers.ts#allocFieldGrid` (`:129`).
- Why: `qDay` is initialised to 1 and only dirty chunks are re-closed. A burned subset of a zone is averaged with untouched cells at 1.0, so the zone mean moves only by the burned fraction. The stage-4 guarantee "never mean-dilute partial coverage" is not met at the roll-up.
- Exact fix: roll up over worked cells only (pass the worked mask or use `io.ts#workedMean`) or weight by `tickWeight` so cells with no samples do not count as 1.0.
- Positive regression: burn half a zone's cells to 0.3; the zone mean must approach 0.3, not ~0.65.
- Negative regression: fully worked zone must produce the same mean as today.

### P1-M2: `spatialNutrientSprayThresholdTable` has no live caller
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable` (`:117`).
- Why: `grep` over `src/farmbench` finds only the definition and a doc-comment mention. A published table that nothing reads cannot be the single authority it claims to be.
- Exact fix: either delete it and rely on the exported constants, or consume it in a calibration check (e.g. a startup assertion comparing each row's value to the constants) so drift is caught.
- Positive regression: a test asserting every row's numeric value equals the exported constant.
- Negative regression: removing the table must not change any run hash.

### P1-M3: `qDayForCell` has no live caller; the grid closes with `closeDayCell`
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#qDayForCell` (`:1164`), `spatial/grid-tick.ts#closeNightChunks` (`:969-973`), `spatial/kernels.ts#closeDayCell` (`:271`).
- Why: Two implementations of the geometric quality blend exist; only `closeDayCell` is used. Divergence between them would be invisible.
- Exact fix: make `closeDayCell` delegate to `qDayForCell` (or delete one) and add a parity test.
- Positive regression: parity test over random accumulator tuples.
- Negative regression: existing Night hashes unchanged.

### P1-M4: `nutrientQByZone` is computed but never exposed to the agent
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#GridFieldStats` (`:193-194`, `:1164`), `tools/registry/grid.ts#liveGridSummary` (`:95-120`).
- Why: The burn-divergence signal is stored only in `lastGridTickStats`, and `get_grid_status` lists `qDayByZone` but not `nutrientQByZone`.
- Exact fix: add `nutrientQByZone: stats?.nutrientQByZone ?? {}` to the `lod` block in `liveGridSummary`.
- Positive regression: tool output includes the map after a Night close.
- Negative regression: payload cap of 25 rows unchanged.

## Low

### P1-L1: `spatial-realism.md` says `gridTickEnabled` returns false for `standard`
- Severity: Low
- Evidence class: source-verified
- File/symbol: `lat.md/spatial-realism.md:5`, `spatial/grid-tick.ts#gridTickEnabled` (`:328-332`), `state/advanced-systems-state.ts:15`.
- Why: The predicate has no ruleset check and `RulesetId` is only `'realism_v1'`. The doc contradicts itself in adjacent sentences.
- Exact fix: delete the `standard` clause and describe the field-presence gate only.
- Positive regression: doc matches code.
- Negative regression: none.

### P1-L2: Calibration catalog states a 2.5x N burn trigger while the code uses 1.4x
- Severity: Low
- Evidence class: committed-artifact
- File/symbol: `catalog/data/realism/calibration.json:32`, `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` (`:77`).
- Why: Stale provenance text. It does not change behaviour but misleads anyone auditing burn parity.
- Exact fix: update the description to 1.4x (or reference the constant) and regenerate provenance.
- Positive regression: catalog text matches the constant.
- Negative regression: no hash change (metadata only).
