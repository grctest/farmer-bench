# Stage 4 - Drainage interaction

## What works (source-verified)

- Tile drainage reaches the soil-water flux: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  calls `tileDrainageForSoilWater` and passes the depth as `tileDrainageMm` to
  `updateSoilWithFlux`, which is the sole writer of drained water to soil
  (lat.md/weather.md#Field weather). `updateSoilWithFlux` caps tile drainage at
  the water above a 0.6-of-available-water floor, so it cannot drain below that.
- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm(field, excessMm, hours = 24)`
  scales the design coefficient by `min(1, hours/24)` and is documented as the
  capacity authority; `effectiveDrainageCoefficientMmPerDay` folds condition,
  blowout, blocked outlet and controlled-drainage retention.
- Draining lowers WFPS, which directly lowers denitrification and leaching -
  the mechanism an agent would invest in.

## Gaps for an agent

- **The hours argument is never supplied**: `tileDrainageForSoilWater` is called
  without `hours` at agronomy-field-weather.ts line 311, so `dailyTileDrainageMm`
  defaults to 24 h and removes a *full day* of drainage capacity on each of the
  four daily ticks (High; the prompt's own note records this).
- Blocked outlet and controlled-drainage settings are reachable through
  `manage_water_ops`, but the readout does not show the resulting effective
  coefficient beside the field's WFPS, so the causal link from drainage
  decision to N-loss avoidance is hard to see (Low).

## Fix

Pass `hours: 6` (or the tick's hours) at the `tileDrainageForSoilWater` call
site; the function already honours it.

## Verdict

**Reachable and functional**, but over-draining by 4x per day.
