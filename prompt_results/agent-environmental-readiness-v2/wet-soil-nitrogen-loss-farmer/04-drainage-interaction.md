# Drainage interaction

## Scope

Tile drainage changes waterlogging and the timing of N loss.

## Design intent

`lat.md/land-water.md#Drainage` says `installTile`, `dailyTileDrainageMm`, `drainedWaterloggingFactor`, `tileBlowoutProbability` and `effectiveDrainageCoefficientMmPerDay` drive drainage; `lat.md/weather.md#Per-field weather and soil settlement` says `updateSoilWithFlux` is the sole writer of tile drainage to soil water and that per-field weather is quarter-day. `lat.md/environmental-systems.md#Environmental readiness integration` says tile drainage reaches `updateSoilWithFlux` through the WFPS and ponded paths.

## What works

- `install_tile` works end-to-end through the dispatcher: probe P6 installed a 40-acre tile system for 3,800,000 cents, derived waterway/wet-spot geometry from slope/soil class, and `get_drainage_risk` reports `tileInstalled:true`, `effectiveDrainageMmPerDay:12`, `blowoutProbability:0.018`, `enablingTool:'manage_water_ops'`. `get_drainage_status` also reports tile condition, outlet state and retention.
- `tileDrainageForSoilWater` accepts `hours` and the live caller passes `hours: 6`; `dailyTileDrainageMm` scales the design capacity by `hours/24`. The prior caveat that tile drainage ignores quarter-day hours is stale in the current tree.
- `updateSoilWithFlux` clamps tile drainage to the tile floor (`wiltingPoint + 0.6 × (fieldCapacity − wiltingPoint)` = 152 mm for loam) and adds it to the drainage term that drives `nitrateLeachingKgHa`.
- `drainageRetentionFactor` from `controlledDrainageRetention` is passed to `tileDrainageForSoilWater` and `updateSoilWithFlux`, so controlled drainage and outlet control modulate the drainage depth.
- `drainageTrafficabilityGain` / `tileReopensField` feed the trafficability gate.

## What is broken or missing for an AI agent

1. **Tile drainage is nearly inert for the loss lens.** `tileDrainageForSoilWater` computes `excessMm = water + rain − fieldCapacity`, so a tile only acts when the profile already exceeds field capacity; the no-tile gravity term in `updateSoilWithFlux` drains the same excess at `hoursScale`. Across the six seeds, seeds 2, 5, 7 and 10 drained **0 mm with and without tile**; seed 1 drained 4.4 mm of tile per year (leaching 2.1 → 3.9 kg/ha) and seed 3 drained 16.6 mm (leaching 8.8 → 11.3 kg/ha). The tool sells tile ($38,000 for 40 ac) against a benefit the agent cannot realise.
2. **`pondDepthMm` is only persisted when a tile exists** (`drainage` becomes defined), so the undrained field's ponding never reaches the wetness readouts, and the live `settleFieldWeatherAndSoil` does not pass `pondedWaterMm` to `updateSoilWithFlux` at all (finding N04-11).
3. **No saturation alert uses the pre-drain WFPS**; `observe-alerts.ts#environmentalReadinessAlerts` compares stored-water WFPS (≤ 0.5 on loam) to the onset, so tile's benefit and the risk it mitigates are both invisible.
4. **`get_drainage_risk`'s `blowoutProbability` is small and the tile is not a meaningful N-loss lever** in the current calibration; the prompt's persona (tile changes timing of N loss) cannot observe that on a normal seed.
5. **Tile drainage cannot relieve stored saturation because `soil.waterMm` is capped at field capacity**: even before the tile comparison, the water balance resets to FC, so the tile's "reopen sooner" effect is only a trafficability flag, not a water-state change.

## Exact fixes

- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`: start the tile from the tile floor / a drainage threshold (e.g. `waterMm - 0.6 × (FC − WP)`) instead of only `waterMm > fieldCapacityMm`, so tile actually draws down a wet profile and changes WFPS and loss timing.
- `src/farmbench/engine/soil.ts#updateSoilWithFlux`: allow the soil-water cap to be the drainable floor when a tile is installed (or apply the tile drainage before capping water at FC) so the tile's water removal is persistent.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`: pass the current pond depth / infiltrated water to `updateSoilWithFlux` as `pondedWaterMm` and persist `pondDepthMm` even when no tile exists.
- `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`: add a tile-benefit/leaching alert based on pre-drain WFPS and the `nitrogenProcessLedger.leachedKgHa` delta; surface `enablingTool: 'get_drainage_risk'` or `'install_tile'`.
- Add a regression test pinning that a drained field loses at least as much nitrate to drainage as the same field undrained in a wet year (and reaches a lower WFPS after the same rain).

## Evidence

- `runtime-probed` P3, P6 (see [verification.md](verification.md)).
- `source-verified`: `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`, `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
