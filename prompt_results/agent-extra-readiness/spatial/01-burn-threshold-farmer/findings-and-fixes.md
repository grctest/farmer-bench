# Findings and fixes — burn-threshold farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with live caller chain or a `--seed 1` probe actually run.

---

## F1 — High: work-order applications never reach the grid nutrient raster

**Source:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones:523-...` and `#applyManureToZones:1001-...` mutate `ZonePlot.soil`. Live chain: tool `fertilise_field`/work order → `scheduler/index.ts:1000 applyZoneDECommit` → `crop-zone-commit.ts:547-557` → `writeZonePlots` → `field.zoneSoils[zoneId]`. Grid consumer: `grid-tick.ts#updateDirtyChunks:599-613` reads `layers.nitrogenKgHa[cellIndex]`, whose only writes are `layers.ts:109` (alloc fill) and `:150-152` (`seedSoils`). `applyCropNutrientUptakeToCell` (`spatial-nutrients-spray-health.ts:314`) has no production caller.

**Impact:** per-cell burn is computed on seeded soil noise rather than on what the agent applied; the over-rate half-field probe has no effect on grid burn.

**Fix:** on zone completion, map `zoneSoils` deltas to grid cells via `zoneStripsForField`, mark chunks dirty, and call the shared `burnFactorsForSoil`/`applyCropNutrientUptakeToCell` at Night close. Add a tool-driven integration test.

---

## F2 — High: `qDayRollup` mean-dilutes partial coverage

**Source:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:779-788` feeds all strip cells (`:706-719`) into `qDayRollup`; `spatial-nutrients-spray-health.ts#qDayRollup:1208-1213` averages every cell in a zone. `coverage.ts#workedFraction:92-99` and `work-orders.ts:1014` measure worked area but only for a sanity note.

**Runtime probe:** `pure.ts` — `[0.3,1] @10 ac` → zone 0.65 vs worked-only 0.30 (dilution 0.35); field 0.965 vs 0.93.

**Fix:** add `workedCellsByZone` to `qDayRollup`, pass the rasterized work-order mask through `applyGridTickToState`, and assert the 0.30 case.

---

## F3 — Medium: threshold table has no production caller

**Source:** `spatialNutrientSprayThresholdTable` (`:117-192`) — grep finds no caller outside its definition and tests. Authorities actually used are the constants plus `burnFactorsForSoil` (`crop-nutrients.ts:292`, `kernels.ts:155`) and `sprayDamageForDeposit` (`crop-operations.ts:811`).

**Fix:** derive both scalar and grid implementations from one exported spec object that the table renders; expose it via a `get_spatial_thresholds` tool.

---

## F4 — Medium: per-cell quality not exposed to the agent

**Source:** `tools/registry/grid.ts#liveGridSummary:39-75` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; grep for `gridQuality|qDayByZone|nutrientQByZone` in `src/farmbench/tools/` → zero matches. `buildObservation` has no spatial-health field.

**Fix:** add the quality fields to `liveGridSummary` and `buildObservation`, and register `get_spatial_health`.

---

## F5 — Medium: realism-only limitation missing from standard-facing docs

**Source:** gating is correct (`grid-tick.ts#gridTickEnabled:287-292`, `scenario.ts#attachRealismZonesToField:275-296`), but `lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-domains.md#Work-order tools` and `README.md#Development` do not say per-cell burn requires `realism_v1`.

**Fix:** add caveats and realism CLI flags to those docs/tool descriptions.

---

## F6 — Low: `sprayDepositCell` is unwired

**Source:** `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:201-208` has no production caller; grid physical quality is hail-only (`grid-tick.ts:638`). `sprayDamageForDeposit` is live at `crop-operations.ts:811`.

**Fix:** call `sprayDepositCell` in `updateDirtyChunks` or delete it and update `lat.md/spatial-internals.md#Cell kernels`.

---

## F7 — Low: older audit's headline finding is stale

**Source:** current `kernels.ts:152-162` imports and calls `burnFactorsForSoil`; probe ratios 1.0–5.0 match the scalar path exactly. The prior claim of local 2.5×/10× constants is no longer present.

**Fix:** none to source; treat the parity regression test as the guard.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Tool applications update `zoneSoils`, never the grid N raster driving burn |
| F2 | High | `qDayRollup([0.3,1])` = 0.65 instead of worked-only 0.30 |
| F3 | Medium | Threshold table unwired; constants/`burnFactorsForSoil` are real authority |
| F4 | Medium | qDay/burn fields absent from all tool reads |
| F5 | Medium | Realism-only caveat absent from standard-facing docs |
| F6 | Low | `sprayDepositCell` dead; grid physical quality hail-only |
| F7 | Low | Prior 2.5× kernel finding is stale — parity now holds |

**Blockers to the lens:** F1 and F2 (applications disconnected; partial coverage diluted). Threshold parity itself now holds.
