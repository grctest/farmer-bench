# Stage 3 - Tile drainage relief and field reopening

Does drainage remove water and reopen fields for work? **Yes for ordinary
wetness; no while a flood event is active.**

## What works (source-verified)

- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm(field, excessMm, hours)`
  removes surplus at the design coefficient scaled by hours, capped by
  condition/blowout/blocked-outlet/controlled-drainage/asset-service factors
  (`effectiveDrainageCoefficientMmPerDay`).
- `tileDrainageForSoilWater` is called from
  `agronomy-field-weather.ts#settleFieldWeatherAndSoil` and its depth is the
  sole tile writer into soil water through `updateSoilWithFlux`
  (`lat.md/weather.md#Field weather`).
- The previous stage-doc High (no `hours`, so 24 h of capacity drained every
  quarter-day tick) is **fixed in the working tree**: the call now passes
  `hours: 6` (`agronomy-field-weather.ts` lines ~309-318), matching one day of
  capacity per day. `drainageNightEffects` still computes its advisory at 24 h,
  but that value is never applied.
- `tileReopensField(waterMm, wp, fc, soilTempC, field)` is consulted by the
  agronomy trafficability path (`agronomy.ts` lines ~1458-1467): a tiled field
  is workable when the excess over the 95% threshold drains within one design
  day, unless frozen. Blowout/blocked outlets cut both the live coefficient and
  the persisted gain, so a stale reading cannot exceed the live coefficient.
- `drainedWaterloggingFactor` gives drained land a better waterlogging score
  than the same undrained field, and `contractorTileWaterloggingRelief` exposes
  the delta for contractor work.
- Tile blowout now rolls only on the Night phase (working tree,
  `agronomy-field-weather.ts` line ~161), queues a real `repair_tile` work
  order, and the `repair_tile` tool completes the bound order and posts the
  engine-derived repair cost. The `drainage:blowout` alert names `repair_tile`
  (`observe-alerts.ts` lines ~1241-1249).
- `manage_water_ops` can block/unblock the outlet (`setOutletBlocked` applied
  in the registry) and set controlled drainage (`setDrainageOutlet`).

## Gaps for an agent

- **Tile is bypassed during an active flood.** `trafficable` is
  `!floodActive && (...)`, so `tileReopensField` is never consulted while the
  flood that triggered the incident is active, and no action shortens a flood
  (finding N4). The lens's "tile reopens the field" story does not apply to the
  flood recovery loop.
- **Pond depth on tiled fields is always zero.** `wetSpotFraction` and
  `waterwayFraction` are never set in production, and `install_tile` ignores
  the caller's design/fraction arguments (finding N1). The waterway sediment
  and conveyance curves are therefore pinned at full exposure / zero
  conveyance, and the pond readout is a constant 0.
- **Persisted pond depth is not fed back into drainage settlement** (finding
  N7).
- **`tileReopensField` ignores pond depth** - see L1.
- Tile drainage only removes water above field capacity (and above the 60%
  available-water floor in `updateSoilWithFlux`); it is not a surface pump, and
  the playbook's `pump` action does nothing (finding N3).

## Verdict

**Reachable and functional outside a flood event**: drainage really removes
water, lowers waterlogging stress and reopens fields, now at the correct
quarter-day rate. It is **not** a flood-reopening lever, and the wet-spot
geometry that makes ponding observable is missing in production.
