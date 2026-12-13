# Stage 4 — Partial coverage

Question: verify `workedFraction` is used so an unworked cell contributes zero burn rather than lowering the mean burn of worked cells.

## What works

- `workedFraction` (`src/farmbench/engine/spatial/coverage.ts#workedFraction`) is the share of mask cells equal to 1. It is used by the work-order mask sanity check (`src/farmbench/engine/scheduler/work-orders.ts:1269`) to compare mask-implied acres against acres-exact `doneAcres`, and by `coverageMetadata` (`coverage.ts:218-240`).
- `coverageCappedRate` (`spatial-nutrients-spray-health.ts#coverageCappedRate`) validates the fraction in `[0,1]` and returns `rate * min(1, workedFraction)`. It is applied by `applyFertilizerToZones` (line 544), `applySprayToZones` (line 821) and `applyManureToZones` (line 1029).
- Untargeted zones are returned unchanged, so a half-field pass does not touch the other half's soil (`applyFertilizerToZones` maps only `targets`).
- The live caller passes a fraction: `zoneWorkedFraction(order, zoneId)` = `zoneProgress[zoneId]/100` (`crop-zone-commit.ts:163-169`), threaded at `crop-zone-commit.ts:1352,1373,1419`.

## What is broken

- The fraction is **per zone**, not per cell, and it is not the coverage mask. A 2× rate over a half-worked zone becomes a 1× rate applied uniformly to *every* cell in that zone. Covered cells never see 2× and unworked cells see 1×. That avoids mean dilution by eliminating the over-rate, but it also eliminates the local burn the lens is supposed to test. The design is documented as intentional in the module comment ("A 2x rate over half a field must not deposit twice the full-rate concentration on the covered half"), yet it contradicts the per-cell guarantee the prompt asks about.
- `applyLimeToZones` does **not** accept `workedFraction`. `crop-zone-commit.ts:1363` passes it through an object spread, which TypeScript does not excess-property-check, so the value is silently dropped and a partial lime pass gets the full rate.
- `zoneWorkedFraction` returns `undefined` when `order.zoneProgress` is absent (for example an unzoned D/E order fanned out per zone at `scheduler/index.ts:2586`), so those zones get the full rate with no coverage cap.
- The raster mask itself is not carried into the application at all. `dirtyChunks` is persisted only when `persistCoverageDirtyChunks`/`coverageDirtyChunks` is requested (`work-orders.ts:1226-1232`); otherwise the grid tick marks every chunk dirty (`grid-tick.ts:1300-1310`). The mask is used for dirty-chunk marking and the acre sanity check, never for deposit.

## Assessment

Partial coverage is acknowledged but implemented as a uniform rate reduction, and one operation (lime) loses it entirely. An unworked cell contributes no burn only because it receives no deposit from an untargeted zone; within a targeted zone it receives a diluted deposit.

Runtime behavior: **not re-probed**.
