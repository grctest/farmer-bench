# Findings and fixes

Re-derived on 2026-12-29 from the current tree (`realism_v1`, seed 1). Findings are ranked by impact on the narrow lens: is the live per-cell weather path real, observable and correct end to end?

Evidence classes: `runtime-probed` (fixed-seed `--seed 1` probes in `probes/`), `source-verified` (file/symbol + live-caller chain), `doc-verified` (`lat.md`).

## Summary table

| Id | Severity | Finding | Primary citation |
|---|---|---|---|
| F-01 | High | Per-cell weather does not reach crop development or stand kill; its per-cell detail collapses to a zone/field mean at the only settlement seam | probe 3/4 + `grid-tick.ts#closeNightChunks`, `agronomy.ts:2162`, `agronomy.ts:1810` |
| F-02 | High | Per-cell weather is not observable by the agent; `get_grid_status` loses settled quality on M/A/E ticks and never exposes `nutrientQByZone` or any weather delta | probe 1/3 + `tools/registry/grid.ts#liveGridSummary`, `grid-tick.ts:215-216` |
| F-03 | Medium | Per-cell temperature delta never feeds frost stress, and the per-cell GDD accumulator has no reader | `grid-tick.ts:1065-1071`, `grid-tick.ts:1138` + probe 4 |
| F-04 | Medium | Per-cell precipitation is sub-percent at field scale and never debits `qDay` while soils are wet; `qDay` can be identical for every cell | probe 2/3 + `weather-field.ts#cellGeometryFor`, `grid-tick.ts:1059` |
| F-05 | Medium | `driftExposure01` is priced only above 1.5× label, and wind speed never enters it (`windU >= 0` is always true) | probe 4 + `weather-field.ts:303-312`, `kernels.ts#sprayDepositCell` |
| F-06 | Medium | The grid hail swath (`hailSwathForDay`) and the stand-kill swath (`hailSwathIntensity`) are independent geometries for the same field/day | `grid-tick.ts:947`, `agronomy.ts:1810-1839` + probe 2/4 |
| F-07 | Low | Docs claim `sprayDepositCell` is advisory-only and the default tick writes only N/P/K/moisture/compaction; the tick actually calls `sprayDepositCell` and also writes `gddAccum`, `sprayDeposit`, `damage01` | `grid-tick.ts:1153-1161`, `lat.md/spatial-internals.md#Cell kernels` |
| F-08 | Low | `standardCellWeatherFor` is an exported helper with zero production callers (documented advisory) | `weather-field.ts:372`, `validity/authority-map.ts:112` |

---

## F-01 (High) — per-cell weather collapses at settlement and never reaches crop development or stand kill

**What happens.**
- `updateDirtyChunks` (`grid-tick.ts:1009`) computes per-cell `tempDeltaC`, `precipFactor`, `hailSwath01`, `driftExposure01` and writes per-cell `moistureMm`, `gddAccum`, and `runningDayQ`.
- At Night, `closeNightChunks` (`grid-tick.ts:1333`) closes per-cell `qDay`, but `qDayRollup` (`grid-tick.ts:1489`) and `zoneStripsForField` (`grid-tick.ts:638`) average it into full-width zone strips. Because weather varies by column and every strip covers every column, all zones settle nearly identically.
- The zoned crop development path `advanceAllZones` (`crop-zones.ts:903`) and the stand-kill path `evaluateCropKillGates` (`crop-kill-gates.ts:140`) are called from `agronomy.ts:2156` and `:1902` with field-level `localWeather` and `hailIntensityByField` (`agronomy.ts:2148`), not per-cell values.
- The only settlement consumer is `gridQualityFactorFor` (`grid-tick.ts:280`), called from `crop-completion-harvest.ts:735` and `crop-completion.ts:1434` — a zone/field mean.

**Probe evidence.**
- Probe 3 (`.out`): `qDayUniqueCellValues: 1`, `qDayByZone` Z-01 == Z-02 == 0.946549.
- Probe 4 (`.out`): swath-centre cell `qDay` 0.916, zone factor 0.942.

**Fix.**
- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` — preserve a per-zone quality distribution (min/mean or a worst-column strip) instead of a single column-averaged mean.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — pass per-zone `qDay`/cell temperature into `advanceAllZones` and the per-cell hail swath into `evaluateCropKillGates` (or add an explicit documented contract that the spatial grid is quality-only).

**Regression scenario.** Seed 1, day 178, hail band at columns 128–192: assert the zone containing the band has a lower harvest yield factor than an unaffected zone, or assert the chosen column-aware zone rollup differs.

---

## F-02 (High) — per-cell weather is not observable; settled quality is lost on Morning reads

**What happens.**
- `get_grid_status` → `liveGridSummary` (`src/farmbench/tools/registry/grid.ts:49-125`) reads quality from `lastGridTickStats()` (`grid-tick.ts:335`), which is overwritten by every M/A/E tick with `qDayByZone: {}` and `fieldQDay: 1` (`grid-tick.ts:1851-1860`). A Morning read after a Night close therefore reports `fieldQDay: 1, qDayByZone: {}` even though `state.gridQuality.fields[fieldId]` holds the settled values (`grid-tick.ts:1741`).
- `nutrientQByZone` exists in `GridFieldStats` (`grid-tick.ts:216`) and is computed by `closeNightChunks` (`:1490-1493`), but no tool returns it; only `_elysia/app/src/sessions/observation.ts:8010` reads it.
- `get_observation` → `buildObservation` (`src/farmbench/engine/observe.ts`) has no grid block at all; probe 1 shows `mentionsGrid: false`, `mentionsPerCellWeather: false`.
- No read exposes `tempDeltaC`, `precipFactor`, `hailSwath01` or `driftExposure01`.
- The `GRID_LOD_DOWNGRADE` notice **is** visible (`grid-tick.ts:1628`, probe 1 `visibleInObservation: true`).

**Probe evidence.**
- Probe 1 (`.out`): `get_grid_status.liveGrid === null` before first tick; `nutrientQByZone` absent; observation has no grid; LOD notice visible.
- Probe 3 (`.out`): morning-tick stats report `fieldQDay: 1, qDayByZone: {}` after a Night that settled `0.946549`.

**Fix.**
- `src/farmbench/tools/registry/grid.ts#liveGridSummary` — accept `state.gridQuality.fields[fieldId]` and prefer it over last-tick stats; add `nutrientQByZone` and a bounded per-zone channel summary.
- `src/farmbench/engine/observe.ts#buildObservation` — add a compact `grid` block (`cellM`, `lodDegraded`, `qDay`, `qDayByZone`, `lastNightClosed`).
- `src/farmbench/engine/spatial/grid-tick.ts#GridFieldStats` — add bounded min/mean/max of the four `CellWeatherDelta` fields per zone (counts, not cell arrays).

**Regression scenario.** Seed 1, after a Night close, call `get_grid_status` at Morning: assert `liveGrid.lod.fieldQDay` equals `state.gridQuality.fields['F-001'].qDay` (not 1) and that `nutrientQByZone` is present.

---

## F-03 (Medium) — temperature delta is asymmetric and `gddAccum` has no reader

**What happens.**
- `grid-tick.ts:1065-1071` computes `thermalQuality = min(heatStressFactor(cellInputs.tMaxC, upperTempC), frostStressFactor(soilTempC, 0))`. The cell delta is in `cellInputs.tMaxC` but frost uses the field scalar `soilTempC`.
- `grid-tick.ts:1138` writes `layers.gddAccum[cellIndex] += gddTick` from per-cell temperature, but `rg gddAccum` shows no crop-development reader (only `grid-tick.ts` and `reserved-kernels.ts`).

**Probe evidence.**
- Probe 4 (`.out`): `heatStressFactor` moves 0.98 / 0.88 / 0.78 for Δ−1 / 0 / +1 °C; live day 178 `thermal` mean = 1.

**Fix.**
- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` — pass `soilTempC + cellInputs.tempDeltaC` into `frostStressFactor`.
- Either wire `layers.gddAccum` into `src/farmbench/engine/crop-zones.ts#advanceZoneTick` or remove the default-path write.

**Regression scenario.** Seed 1 hot day: assert `thermalQuality` decreases with a positive `tempDeltaC`; on a cold day assert the frost factor responds to the cell delta.

---

## F-04 (Medium) — per-cell precipitation is tiny at field scale and invisible in `qDay` when wet

**What happens.**
- `cellGeometryFor` (`weather-field.ts:90`) uses `convectiveRainCorrelation(distKm)` with an 8.5 km decay; F-001 is 200 m wide so correlation ≈ 1 across the field, leaving a ~1% wet-day `precipFactor` spread driven by residual noise.
- `waterQuality = et / etPotential` (`grid-tick.ts:1059`) is 1 whenever soil water is not limiting; on a wet day all cells settle to the same quality channels (`qDayUniqueCellValues: 1`).

**Probe evidence.**
- Probe 2 (`.out`): wet-day `precipFactor` 1.5909–1.6063 across columns.
- Probe 3 (`.out`): `moistureMm` differed 178.56–181.59, but `qDay` was identical on all 161,800 cells.

**Fix.**
- `src/farmbench/engine/spatial/weather-field.ts#cellGeometryFor` — use a field-local storm scale or an explicit shorter correlation for sub-km fields; or document the sub-percent spread as intended.
- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` — add a waterlogging/wet-excess quality debit so per-cell excess precipitation reaches `qDay`.

**Regression scenario.** Seed 1 wet day: assert per-cell `qDay` has >1 distinct value, or assert the per-cell moisture spread is reflected in a channel mean.

---

## F-05 (Medium) — `driftExposure01` is priced only above 1.5× label and ignores wind speed

**What happens.**
- `cellDelta` (`weather-field.ts:303-312`) uses `windU >= 0 ? columnFraction : 1 - columnFraction`; `windU` is `windMs` (always ≥ 0), so wind speed never affects `driftExposure01`. Only `windDirectionDeg` (east component) changes it.
- The only consumer is `grid-tick.ts:1153` → `sprayDepositCell` (`kernels.ts:206`), whose damage gate is `deposit > 1.5`.

**Probe evidence.**
- Probe 4 (`.out`): 1.0× label → damage 0 with or without drift; 2.0× label → 0.136 vs 0.200.
- `driftExposure01` values in probe 2: 0.6166 at col 90, 0 elsewhere.

**Fix.**
- `src/farmbench/engine/spatial/weather-field.ts#cellDelta` — make the drift roll threshold scale with wind (`windMs`) instead of the always-true `windU >= 0` branch.
- If drift is meant to be a real risk, add a priced outcome beyond the over-label damage path; otherwise document the over-label-only gate in `lat.md/weather.md#Field weather`.

**Regression scenario.** Seed 1: with deposit 1.0× label, assert drift exposure has no effect; with deposit 2.0× label, assert damage differs between upwind and downwind cells.

---

## F-06 (Medium) — two independent hail swath geometries

**What happens.**
- Grid: `grid-tick.ts:947` → `hailSwathForDay` (`weather-field.ts:147`) bands by `columnFraction` (field-relative, full length across rows).
- Crop kill: `agronomy.ts:1810` → `hailSwathIntensity` (`weather.ts:1651`) bands geographically (600 m band around a seeded storm track), then `hailDamageForField` (`weather.ts:1703`) and `hailIntensityByField` (`agronomy.ts:1839`, `:2148`) feed `evaluateCropKillGates`.
- The two share the same `isEventActive('hail')` gate but not the same geometry, so for the same field/day a cell can be inside the grid swath and outside the kill swath (or vice versa).

**Probe evidence.**
- Probe 2 (`.out`): grid swath at day 178 is columns 128–192 (centre 0.8043).
- Probe 4 (`.out`): the live grid applies that band; the kill gate is source-verified to use the other helper.

**Fix.**
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — derive both the grid swath and the kill intensity from one authority (pass `hailSwathForDay` centre/half-width into `evaluateCropKillGates`, or pass `hailSwathIntensity` into `updateDirtyChunks`).

**Regression scenario.** Seed 1 hail day: assert the cell with the highest grid `hailSwath01` lies inside the field swath used by the kill gate.

---

## F-07 (Low) — docs contradict the live tick

**What happens.**
- `lat.md/spatial-internals.md#Cell kernels` says `sprayDepositCell` "is advisory-only — no live engine system calls it". It is called at `grid-tick.ts:1153` in the default tick.
- `lat.md/spatial-realism.md#Grid truth` says the default live tick "reads or writes only the N/P/K, moisture and compaction layers". It also writes `gddAccum` (`:1138`), `sprayDeposit` (`:1158`) and `damage01` (`:1161`).

**Fix.**
- Update both `lat.md` sections to match the source (live `sprayDepositCell`; list the actual default-tick layer writes).

**Regression scenario.** Documentation lint / anchor review: the named helpers and layer list must match `grid-tick.ts`.

---

## F-08 (Low) — `standardCellWeatherFor` has no production caller

**What happens.**
- `weather-field.ts:372` exports `standardCellWeatherFor`; `rg` finds callers only in `tests/` and the advisory text in `validity/authority-map.ts:112`. `lat.md/weather.md#Field weather` already calls it advisory and says live truth comes from `cellWeatherInputs`.

**Fix.**
- Either delete it or keep it explicitly test-only; it should not be presented as a production weather helper.

**Regression scenario.** `knip` / caller audit should not report it as a production export once it is removed or scoped.

---

## Positive results (no finding)

- `cellDelta`, `cellWeatherInputs`, `hailSwathForDay` are deterministic at seed 1 and have live callers (`probe 2`, `grid-tick.ts:947/1009/1024`).
- The per-cell moisture write is real (`probe 3`: 178.56–181.59).
- The hail swath is a contiguous band and debits `qDay` (`probe 2`, `probe 4`).
- `GRID_LOD_DOWNGRADE` is emitted and visible in the agent observation feed (`probe 1`).
- `gridQualityFactorFor` reaches harvest yield (`crop-completion-harvest.ts:735`).

