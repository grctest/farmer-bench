# Findings and fixes

Severity-ranked. Evidence is source-only (no dispatcher probe; runtime **not re-probed** per `_rerun/RULES.md`).

## High

### H1. Fertilizer applications never reach the grid N/P/K rasters the burn evaluation reads

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots` writes only `field.zoneSoils` and `zone.sprayDamage`; `src/farmbench/engine/spatial/grid-tick.ts#allocSoilsForField` + `allocFieldGrid` seed raster N/P/K once from `field.soil` (`grid-tick.ts:356,481`); the only later raster N/P/K writes are uptake debits at `grid-tick.ts:819-831`.
- **Live chain:** `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`) ← `applyZoneDECommit` (`crop-zone-commit.ts:1392`) ← `runScheduler` (`scheduler/index.ts:1157,2586`) ← scheduler tick ← `runTick`. `nutrientCellTick` ← `updateDirtyChunks` ← `applyGridTickToState` ← agronomy tick (`agronomy.ts:2219`).
- **Effect:** a 2× over-application cannot raise a cell's N ratio above 1.4, so `burnFactorsForSoil` never fires from agent work. The burn mechanic is unreachable in a live run.
- **Fix:** give the grid tick a per-zone soil-commit delta: on `ZONE_COMPLETE`/D-E commit, copy `zoneSoils[zoneId]` into the N/P/K (and pH/OM) raster cells of that zone's strips for dirty chunks; or have `writeZonePlots` emit a `gridDelta` applied by `applyGridTickToState`. Add a parity test that a half-field 2× pass produces a burn in the worked strip and none in the untouched strip.

### H2. Zone spray damage never reaches grid `damage01`, `sprayDeposit` or field quality

- **Where:** `applySprayToZones` (`spatial-nutrients-spray-health.ts:812-926`) writes `zone.sprayDamage`; `layers.sprayDeposit` is only ever written from its own prior value (`grid-tick.ts:856-863`); `writeZonePlots` never writes `field.sprayDamage`; `rollupZoneScalars.sprayDamage` (`field-zones.ts:253`) is consumed only by `describeFieldZones` (`field-zones.ts:557`), a `get_zones` reader.
- **Live chain:** spray order → `applyZoneDECommit` → `applySprayToZones`; grid close → `updateDirtyChunks` → `closeNightChunks` → `gridQualityFactorFor` → harvest/NAV.
- **Effect:** over-rate phytotoxicity is an advisory zone record. It cannot change `q_day`, yield or NAV.
- **Fix:** seed `layers.sprayDeposit` from the work order's deposit for covered chunks (rate vs label), let `sprayDepositCell` accrue `damage01`, and either roll `zone.sprayDamage` into the field scalar used by `agronomy.ts:1783` or price it directly in harvest settlement. Add a settlement test.

## Medium

### M1. `spatialNutrientSprayThresholdTable` has no live caller

- **Where:** `spatial-nutrients-spray-health.ts:117`; only tests import it.
- **Fix:** expose it through `get_crop_protection_label` or `get_grid_status` diagnostics, or delete it and reference the constants.

### M2. `qDayForCell` is a dead duplicate of the live `closeDayCell`

- **Where:** `spatial-nutrients-spray-health.ts:1164`; no caller. Live close: `src/farmbench/engine/spatial/kernels.ts#closeDayCell` from `grid-tick.ts#closeNightChunks`.
- **Fix:** make `closeDayCell` delegate to `qDayForCell` (single authority) or remove `qDayForCell`.

### M3. `applyCropNutrientUptakeToCell` has no live caller

- **Where:** `spatial-nutrients-spray-health.ts:314`; no caller in `src/`, `scripts/` or `tests/` beyond none.
- **Fix:** wire it into the zone crop advance or delete it; a published per-cell uptake that nothing uses undermines the per-cell claim.

### M4. Partial lime passes ignore `workedFraction`

- **Where:** `applyLimeToZones` (`spatial-nutrients-spray-health.ts:1116`) has no `workedFraction` input; `crop-zone-commit.ts:1363` passes it in a spread, which TypeScript does not excess-property-check.
- **Fix:** add `workedFraction?: number` to the input and apply `coverageCappedRate(tonsPerAcre, workedFraction)`; add a test that a half pass applies half the lime.

### M5. No per-cell nutrient/spray observability

- **Where:** `get_zone_detail` returns synthetic `{cellIdx, zoneId}` rows (`observability.ts#getZoneDetail`); `get_field_status` has no `cellM`; only zone `sprayDamage` appears as alert text (`zone-observability.ts`).
- **Fix:** add a bounded per-cell summary (N/P/K means, deposit, damage, burn factor) to `get_grid_status` or `get_zone_detail`, capped and paged like the existing readers.

## Low

### L1. Partial coverage is implemented as a uniform rate cap, not per-cell application

- **Where:** `coverageCappedRate` (`spatial-nutrients-spray-health.ts:492`) in `applyFertilizerToZones:544`, `applySprayToZones:821`, `applyManureToZones:1029`; the fraction is `zoneProgress/100` (`crop-zone-commit.ts:163`), not the coverage mask.
- **Effect:** a 2× half pass becomes a 1× whole-zone pass; no cell ever experiences the over-rate, so local burn cannot be observed by design.
- **Fix:** apply per worked cell using the raster mask (already built in `work-orders.ts`), keeping the full-rate-equivalent cap as a separate guard; document the chosen semantics.

### L2. `zoneWorkedFraction` is undefined for fanned-out unzoned orders

- **Where:** `crop-zone-commit.ts:163-169`; `scheduler/index.ts:2586` fans an unzoned D/E order to every zone with no `zoneProgress`.
- **Effect:** full rate to every zone with no coverage cap.
- **Fix:** derive the fraction from the order's `doneAcres/order.acres` when per-zone progress is absent.
