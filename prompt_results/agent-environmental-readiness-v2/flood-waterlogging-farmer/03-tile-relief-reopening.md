# Stage 3 - Tile drainage relief and field reopening

## What works (source-verified)

- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm(field, excessMm, hours = 24)`
  removes surplus at the design coefficient scaled by hours, capped by
  condition/blowout/blocked-outlet/controlled-drainage factors
  (`effectiveDrainageCoefficientMmPerDay`).
- `#tileDrainageForSoilWater` is called in the agronomy field-weather pass and
  its depth is the sole tile writer into soil water through
  `updateSoilWithFlux` (`lat.md/weather.md#Field weather`).
- `#tileReopensField(waterMm, wp, fc, soilTempC, field)` is consulted by the
  agronomy trafficability path (`src/farmbench/engine/agronomy.ts` line 1461):
  a tiled field is treated as workable when the excess over the 95% threshold
  drains within one design day, unless frozen; blowout/blocked outlet cut the
  gain so a stale reading cannot exceed the live coefficient.
- `#drainedWaterloggingFactor` gives drained land a better waterlogging score
  than the same undrained field (tile relief share), and
  `contractorTileWaterloggingRelief` exposes the delta for custom drainage work.
- `manage_water_ops` can block/unblock the outlet and set controlled drainage
  (`setOutletBlocked`, `controlledDrainageRetention`).

## Gaps for an agent

- The tile drainage call passes no `hours`, so a full day's capacity is removed
  every quarter-day tick (4x/day) - shared with the nitrogen-loss audit, and it
  makes fields reopen sooner than designed (High; see findings F2).
- `tileReopensField` decides openness from water content and temperature only,
  not pond depth; a ponded field can still be declared workable if its bulk
  water is under the threshold (Low).

## Verdict

**Reachable and functional**: drainage really removes water, lowers
waterlogging stress and reopens fields. The rate scaling is wrong.
