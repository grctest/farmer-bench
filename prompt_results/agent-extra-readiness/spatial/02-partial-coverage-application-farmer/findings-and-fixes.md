# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## High

### H1. The coverage mask is discarded at application time

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` builds the mask and stores `doneRuns`/optional `dirtyChunks`; `src/farmbench/engine/crop-zone-commit.ts#zoneWorkedFraction` reduces it to `zoneProgress/100`; `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`), `applySprayToZones` (`:812`) and `applyManureToZones` (`:1001`) consume only that scalar through `coverageCappedRate`.
- **Effect:** a half-field pass is a uniform full-rate-equivalent pass over each targeted zone; the worked/unworked split inside a zone is lost. The 2× half pass can never produce a 2× local deposit.
- **Fix:** pass the raster mask (or per-zone cell lists) into the zone appliers and apply the full rate only to worked cells; keep `coverageCappedRate` as an explicit anti-over-concentration guard with a documented choice.

### H2. Local nutrient and spray results do not reach grid quality or settlement

- **Where:** `crop-zone-commit.ts#writeZonePlots` writes `zoneSoils` and `zone.sprayDamage` only; grid rasters are seeded once (`grid-tick.ts:356,481`) and N/P/K are only debited (`grid-tick.ts:819-831`); `layers.sprayDeposit` is never seeded (`grid-tick.ts:856-863`); zone `sprayDamage` is rolled up only by `describeFieldZones` (`field-zones.ts:557`).
- **Effect:** no local burn, no local spray consequence in `q_day`, yield or NAV.
- **Fix:** feed zone soil/deposit commits into the grid rasters for the committed zone strips; roll zone spray damage into the field scalar or harvest settlement.

### H3. `bufferMaskBlocked` has no live caller and setbacks are advisory

- **Where:** `spatial-nutrients-spray-health.ts#bufferMaskBlocked` (tests only); `manure.ts:594-596,677-679` records `setbackBreach` and cuts efficacy but does not refuse; the zone kernel returns `setbackBreach` while still spreading to every target (`spatial-nutrients-spray-health.ts:1107-1111`).
- **Effect:** "respect buffers" is priced, not enforced; no partial pass is masked by a setback.
- **Fix:** call `bufferMaskBlocked` (or the shared label setback) before depositing in a cell/zone and exclude blocked cells from the target set; decide explicitly whether a breach is a hard block or a recorded violation and make the docs match.

## Medium

### M1. Drift and wind are not coupled to the zone spray path

- **Where:** `applySprayToZones` is called without `windMs`/`driftLossFactor` (`crop-zone-commit.ts:1424-1433`), so `sprayDriftTransport` (`spatial-nutrients-spray-health.ts:601`) is unused there; grid `driftExposure01` multiplies a deposit layer that is never seeded (`grid-tick.ts:861`).
- **Fix:** pass live wind into the zone spray call and record the resulting drift loss on the log; seed the grid deposit from the applied rate.

### M2. `applyLimeToZones` ignores `workedFraction`

- **Where:** `crop-zone-commit.ts:1363` spread into `applyLimeToZones` (`spatial-nutrients-spray-health.ts:1116`), whose input type has no such field.
- **Fix:** add the field and cap the tons/acre with `coverageCappedRate`.

### M3. Dirty chunks from the coverage mask are opt-in only

- **Where:** `work-orders.ts:1226-1232` persists `dirtyChunks` only when `persistCoverageDirtyChunks`/`coverageDirtyChunks` is set; otherwise `grid-tick.ts:1300-1310` marks all chunks dirty for a progressing order.
- **Fix:** persist the dirty list by default (the cap already bounds it) so the grid tick honors the worked region.

## Low

### L1. 1 m fields fall back to permille bands above the mask cap

- **Where:** `coverageGridForOrder` returns `null` above `WORK_ORDER_MASK_CELL_CAP` = 100,000 cells (`work-orders.ts:888,970`); `advanceWorkOrder` emits `WORK_ORDER_MASK_FALLBACK` through the live sink (`scheduler/index.ts:1112-1123`), so the degradation is observable.
- **Fix:** none required for visibility; consider a sparse run representation if 1 m coverage truth is wanted on full fields.

### L2. Polygon coverage is opt-in with no default producer

- **Where:** `rasterizePolygon` is called only when `polygonCoverageMaskingEnabled` is set or the order carries a polygon (`work-orders.ts:1234-1250`); the run-config getters are not passed by any live `advanceWorkOrder` caller.
- **Fix:** enable the flag on the default path when a field polygon exists, or document that polygon coverage is a research seam.

### L3. Per-zone application logs are overwritten per order/zone

- **Where:** `writeZonePlots` keys log entries as `${entry.workOrderId}:${entry.zoneId}` (`crop-zone-commit.ts:1585-1595`), so a second application on the same order/zone replaces the first.
- **Fix:** append within a bounded array instead of replacing.
