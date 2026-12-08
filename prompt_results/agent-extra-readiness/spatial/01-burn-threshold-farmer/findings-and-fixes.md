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
- Re-verified: `ensureFieldGrid` still returns the existing entry without re-seeding (`grid-tick.ts:444-453`), `allocSoilsForField` reads only `field.soil` at allocation (`:335-346`), `writeZonePlots` writes only `zoneSoils` (`crop-zone-commit.ts:871-886`), and no file under `engine/spatial/` mentions `zoneSoils` (grep) (source-verified).
- Scope extension: the same disconnect applies to spray. `applySprayToZones` writes zone `sprayDamage` (`crop-zone-commit.ts:730`), while the grid spray layer is only recomputed from itself (`grid-tick.ts:783-794`: `sprayDepositCell({rateVsLabel: sprayBefore...})`), so no tool ever seeds `layers.sprayDeposit` either.
- Fix assessment: Valid as written. The proposed `syncZoneSoilsToGrid` should also sync spray damage/deposit or the title overpromises.

### P1-H2: Per-cell nutrient uptake and burn results are computed and discarded; raster N/P/K never deplete
- Severity: High
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#updateDirtyChunks` (`:740-765`), `spatial/kernels.ts#nutrientCellTick` (`:134-176`).
- Why: `nutrientCellTick` returns `uptakeN/P/K` and burn factors; the tick only reads `tick.nutrientQuality`. It never writes the updated pools back to `layers.nitrogenKgHa` etc. (only `moistureMm` is written at `:718`). Nutrient quality is thus effectively constant and cannot respond to crop demand or applications.
- Exact fix: after the call, subtract the uptake from the layers: `layers.nitrogenKgHa[cellIndex] = Math.max(0, cellNitrogen - tick.uptakeN)` (same for P/K), and mark the chunk dirty so the change persists.
- Positive regression: with demand > 0 over a full year, the mean raster N must decrease monotonically and the nutrient quality must vary across the season.
- Negative regression: with `cropId === null` (no demand), the layers and checksum must be unchanged.
- Re-verified: `nutrientCellTick` returns `uptakeN/P/K` (`kernels.ts:163-175`), and the tick consumes only `tick.nutrientQuality` (`grid-tick.ts:740-764`); no N/P/K layer is written back (source-verified).
- Scope extension: `mineralizedN` is added to uptake (`grid-tick.ts:753-758`) but `organicMatterPct` is never debited, so mineralization also mints N each tick.
- Fix assessment: Valid as written. Clamp at zero and mark the chunk dirty; also subtract mineralized N from OM to keep the pool conservative.

## Medium

### P1-M1: `qDayRollup` mean-dilutes a local burn with neutral unworked cells
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#qDayRollup` (`:1198-1222`), `spatial/grid-tick.ts#closeNightChunks` (`:956-1001`), `spatial/layers.ts#allocFieldGrid` (`:129`).
- Why: `qDay` is initialised to 1 and only dirty chunks are re-closed. A burned subset of a zone is averaged with untouched cells at 1.0, so the zone mean moves only by the burned fraction. The stage-4 guarantee "never mean-dilute partial coverage" is not met at the roll-up.
- Exact fix: roll up over worked cells only (pass the worked mask or use `io.ts#workedMean`) or weight by `tickWeight` so cells with no samples do not count as 1.0.
- Positive regression: burn half a zone's cells to 0.3; the zone mean must approach 0.3, not ~0.65.
- Negative regression: fully worked zone must produce the same mean as today.
- Re-verified: `qDayRollup` still takes the arithmetic mean of every cell (`spatial-nutrients-spray-health.ts:1208-1217`), `qDay` is initialised to 1 (`layers.ts:129`), and `closeNightChunks` only re-closes dirty chunks (`grid-tick.ts:956-986`) (source-verified).
- Fix assessment: Needs improvement. Weighting by `tickWeight` does not distinguish worked from unworked cells - every cell in a ticked chunk has weight. The roll-up needs the worked mask (or an explicit decision that unworked cells legitimately count at 1.0, since zone NAV values the whole zone).

### P1-M2: `spatialNutrientSprayThresholdTable` has no live caller
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable` (`:117`).
- Why: `grep` over `src/farmbench` finds only the definition and a doc-comment mention. A published table that nothing reads cannot be the single authority it claims to be.
- Exact fix: either delete it and rely on the exported constants, or consume it in a calibration check (e.g. a startup assertion comparing each row's value to the constants) so drift is caught.
- Positive regression: a test asserting every row's numeric value equals the exported constant.
- Negative regression: removing the table must not change any run hash.
- Re-verified: grep over `src/farmbench` still finds only the definition (`:117`) and the module doc mention (`:7`) (source-verified).
- Fix assessment: Valid as written.

### P1-M3: `qDayForCell` has no live caller; the grid closes with `closeDayCell`
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#qDayForCell` (`:1164`), `spatial/grid-tick.ts#closeNightChunks` (`:969-973`), `spatial/kernels.ts#closeDayCell` (`:271`).
- Why: Two implementations of the geometric quality blend exist; only `closeDayCell` is used. Divergence between them would be invisible.
- Exact fix: make `closeDayCell` delegate to `qDayForCell` (or delete one) and add a parity test.
- Positive regression: parity test over random accumulator tuples.
- Negative regression: existing Night hashes unchanged.
- Re-verified: `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) still has no caller; the grid closes with `closeDayCell` (`kernels.ts:271`, called at `grid-tick.ts:969`) (source-verified).
- Fix assessment: Valid as written. Note the two differ today: `qDayForCell` defaults sensitivities to 1/6 and clamps each accumulator, while `closeDayCell` uses `DEFAULT_SENSITIVITIES` and a zero-GDD thermal fallback, so a parity test must pin both semantics.

### P1-M4: `nutrientQByZone` is computed but never exposed to the agent
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#GridFieldStats` (`:193-194`, `:1164`), `tools/registry/grid.ts#liveGridSummary` (`:95-120`).
- Why: The burn-divergence signal is stored only in `lastGridTickStats`, and `get_grid_status` lists `qDayByZone` but not `nutrientQByZone`.
- Exact fix: add `nutrientQByZone: stats?.nutrientQByZone ?? {}` to the `lod` block in `liveGridSummary`.
- Positive regression: tool output includes the map after a Night close.
- Negative regression: payload cap of 25 rows unchanged.
- Re-verified: `nutrientQByZone` exists on `GridFieldStats` (`grid-tick.ts:194`) and in the Night stats (`:1164`), but `liveGridSummary`'s `lod` block exposes only `qDayByZone` (`tools/registry/grid.ts:104-120`) (source-verified).
- Fix assessment: Valid as written, but the map is only non-empty on the Night tick (`grid-tick.ts:1254-1267` pushes empty maps for M/A/E), so pair it with the persisted last-Night fallback (NEW-01).

## Low

### P1-L1: `spatial-realism.md` says `gridTickEnabled` returns false for `standard`
- Severity: Low
- Evidence class: source-verified
- File/symbol: `lat.md/spatial-realism.md:5`, `spatial/grid-tick.ts#gridTickEnabled` (`:328-332`), `state/advanced-systems-state.ts:15`.
- Why: The predicate has no ruleset check and `RulesetId` is only `'realism_v1'`. The doc contradicts itself in adjacent sentences.
- Exact fix: delete the `standard` clause and describe the field-presence gate only.
- Positive regression: doc matches code.
- Negative regression: none.
- Re-verified: `gridTickEnabled` still checks only `gridRef && zones` (`grid-tick.ts:328-332`), `RulesetId` is still `'realism_v1'` only (`state/advanced-systems-state.ts:15`), and `lat.md/spatial-realism.md:5` still contains both contradictory sentences (source-verified).
- Fix assessment: Valid as written.

### P1-L2 (Low, path corrected) Calibration catalog states a 2.5x N burn trigger while the code uses 1.4x
- Severity: Low
- Evidence class: committed-artifact
- File/symbol: `src/farmbench/catalog/data/realism/calibration.json:32` (was cited without the `src/farmbench/` prefix), `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` (`:77`).
- Why: Stale provenance text. It does not change behaviour but misleads anyone auditing burn parity. The same file is stale for the N slope (0.2 vs the code's 0.25 at `:81`), the P/K trigger (10 vs 25 at `:88`) and the P/K soil minimum (2000 vs 1500 kg/ha at `:98`).
- Exact fix: update the four descriptions to reference the exported constants and regenerate provenance.
- Positive regression: catalog text matches the constants.
- Negative regression: no hash change (metadata only).
- Re-verified: the file is `src/farmbench/catalog/data/realism/calibration.json` with `n-burn-ratio-trigger` value 2.5 at line 32-33; the code constants are 1.4/0.25/25/1500 (source-verified + committed-artifact).

## New findings (enhancement pass)

### NEW-01: `get_grid_status` reports `fieldQDay: 1` and an empty `qDayByZone` on every M/A/E tick
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial/grid-tick.ts#applyGridTickToState` (`:1254-1267`); `tools/registry/grid.ts#liveGridSummary` (`:95,117-118`); persisted truth `GridQualityState` (`grid-tick.ts:1147-1153`).
- Why: On M/A/E ticks the stats pushed for each field carry `qDayByZone: {}` and `fieldQDay: 1`, and `liveGridSummary` reads `lastGridTickStats()` rather than the persisted `state.gridQuality`. After a Night close that recorded a burn (say 0.4), the very next Morning read shows `fieldQDay: 1` - indistinguishable from a perfect field - until the next Night close. Stage 1 documents the reset, but reporting `1` instead of the last known value is actively misleading.
- Exact fix: In `liveGridSummary`, prefer `state.gridQuality?.fields[field.id]` for `fieldQDay`/`qDayByZone` and label them with their `yearIndex`/`day`; keep the per-phase stats as separate diagnostic fields.
- Regression scenario (positive): after a Night close at qDay 0.4, a Morning `get_grid_status` still reports 0.4 with its close date.
- Regression scenario (negative): before any Night close the tool reports null/absent quality, not 1.

## Enhancement pass summary
- P1-H1: Confirmed (High). Scope extended to spray; fix valid with spray sync added.
- P1-H2: Confirmed (High). Scope extended to OM mineralization; fix valid.
- P1-M1: Confirmed (Medium). Fix needs improvement (worked mask, not tickWeight).
- P1-M2: Confirmed (Medium). Fix valid.
- P1-M3: Confirmed (Medium). Fix valid; parity test must pin both semantics.
- P1-M4: Confirmed (Medium). Fix valid; pair with NEW-01.
- P1-L1: Confirmed (Low). Fix valid.
- P1-L2: Corrected (Low) - path fixed to `src/farmbench/catalog/data/realism/calibration.json` and four stale rows, not one.
- NEW-01: New (Low) - M/A/E stats mask the last Night quality.
- Totals: 7 confirmed, 1 corrected, 0 invalidated, 1 new. Verdict unchanged: Partially functional.
