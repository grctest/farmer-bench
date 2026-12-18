# Stage 4 - Drainage interaction

## What works (source-verified)

- Tile drainage reaches the soil-water flux:
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  calls `tileDrainageForSoilWater` with `hours: 6` (~309-318) and passes the
  depth as `tileDrainageMm` to `updateSoilWithFlux`, which is the sole writer of
  drained water (`lat.md/weather.md#Field weather`). `updateSoilWithFlux` caps
  tile drainage at the water above the 0.6-of-available-water floor
  (~550-561).
- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` (~206-221) scales
  the design coefficient by `min(1, hours/24)`, and
  `#effectiveDrainageCoefficientMmPerDay` (~185-203) folds condition, blowout,
  blocked outlet, controlled-outlet retention, and the persisted asset-service
  derate into one coefficient.
- Tile failure and repair are wired: the blowout roll is now Night-only
  (agronomy-field-weather.ts ~159-164), `applyTileBlowout` degrades the run, and
  a `repair_tile` work order is queued (~187-247). `manage_water_ops` can block
  or unblock the outlet and set the outlet mode (`water-operations.ts`
  `#setDrainageOutlet` ~726-762, registry ~281-303).
- Draining lowers WFPS, which lowers denitrification and leaching - the
  mechanism an agent would invest in.

## Gaps for an agent

- Controlled drainage is inverted: `tileDrainageForSoilWater` lowers the
  drainage threshold by the retention factor (~241-244) while the capacity is
  also cut (~185-203), so a controlled outlet drains water a free outlet would
  hold and can pull the field below field capacity toward the tile floor.
  (F2)
- `outletControlFactor` resolves the retention age from `outletSetDay ?? 0`,
  so the capacity factor never ages past its 0.35 minimum even as the
  threshold factor grows to 0.6. (F2)
- The blowout risk readout omits the storm multiplier the nightly roll uses,
  and the `DRAINAGE_NIGHT` notice says drainage is "charged once" although it
  settles every tick. (F10)
- The ponded-water credit divides a per-hour drainage rate by 24 before
  passing it as a mm/day amount (`soil.ts` ~586-589), so ponding is barely
  credited in the readout. (F7)

## Verdict

**Reachable and functional** for free outlets (hours now honoured, repairs
wired). Controlled outlets invert the advertised retention and are the main
drainage defect.
