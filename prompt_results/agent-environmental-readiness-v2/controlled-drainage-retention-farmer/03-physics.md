# Stage 3 — Physics

**Question:** Do `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater` change the daily water balance on the very next tick?

**Verdict: YES — this is the main resolved seam.** Retention is consumed by the live field-weather tick and the single soil-water writer applies the drainage depth. Two caveats remain (F1, F2).

## Intent from the docs

- `lat.md/weather.md#Per-field weather and soil settlement`: "Weather reaches soil at quarter-day scale: precipitation and `et0` are divided by four ... `updateSoilWithFlux` is the sole writer of tile drainage to soil water — `tileDrainageForSoilWater` supplies the depth ... `controlledDrainageRetention` modulates drainage"; one-time `DRAINAGE_NIGHT` notice reports it.
- `lat.md/crops.md#Soil`: `updateSoilWithFlux` applies water and nutrient movement; `isTrafficable` gates fieldwork.
- `lat.md/environmental-systems.md#Weather, physics and reachability`: "real tile drainage from `tileDrainageForSoilWater` ... reaches `updateSoilWithFlux`".
- `lat.md/land-water.md#Drainage`: the coefficient scales for condition, blowout, blocked outlet, control and asset service.

## Source-verified live chain

`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`:

1. Computes local weather via `weatherForField` (lines 132–141) and a quarter-day precipitation `localWeather.precipMm / 4` (line 304).
2. Computes `drainageRetentionFactor = controlledDrainageRetention(field.drainage, context.completedClock.day)` (lines 305–308) — the real day, so the grown retention is used here.
3. Computes `tileDrainageMm = tileDrainageForSoilWater({ field: drainage, waterMm: field.soil.waterMm + precipitationMm, fieldCapacityMm, drainageRetentionFactor, hours: 6 })` (lines 309–318).
4. Calls `updateSoilWithFlux(field.soil, { precipMm, et0Mm, airTempC, hours: 6, drainageRetentionFactor, tileDrainageMm })` (lines 319–326) — the sole soil-water writer.
5. Emits a once-per-field-night `DRAINAGE_NIGHT` notice when `tileDrainageMm > 0` (lines 330–349).

`src/farmbench/engine/soil.ts#updateSoilWithFlux` (lines 521–569) applies `retention` directly: `gravityDrainage = excessWaterMm * (1 - retention) * hoursScale` (line 549), then clamps `tileDrainage` against the remaining water above a tile floor (lines 550–561), and writes `waterMm` (lines 563–569). So a higher retention leaves more water in the soil on the next read.

`src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` (lines 230–246) derives `excessMm` from `waterMm - fieldCapacityMm * (1 - retention)` and passes it to `dailyTileDrainageMm`, whose capacity is `effectiveDrainageCoefficientMmPerDay(field) * min(1, hours/24)` (lines 206–221).

`effectiveDrainageCoefficientMmPerDay` (lines 185–203) multiplies design × condition × blowout × blocked-outlet × control × `assetServiceFactor`, so installing tile, repairing a blowout, blocking/unblocking, setting a controlled outlet and failed ditch/culvert assets all move the coefficient.

## What works

- The previously suspected "retention published but not consumed by the field weather tick" seam is **closed**: the retention factor is computed with the current clock day and consumed by both `tileDrainageForSoilWater` and `updateSoilWithFlux`.
- The coefficient respects all management levers (`condition`, `tileBlowout`, `outletBlocked`, `outletControl`, `assetServiceFactor`).
- `blowoutProbabilityForField` (new symbol, `agronomy-field-weather.ts` lines 71–99) is the live hazard authority: `settleFieldWeatherAndSoil` rolls `stormTileBlowoutProbability` on the `weather` stream at night (lines 174–186), applies `applyTileBlowout` and queues a `repair_tile` work order (lines 187–247).
- `coverFractionForField` (new symbol, `soil.ts` lines 1383–1391) feeds the settled residue/cover into `runoffForField` via `settleFieldWeatherAndSoil` line 300–303 and the runoff call at 355–365.

## Caveats

- **F1:** the blocked-outlet term is the fixed literal `0.25`, not a state-derived throttle; no day-blocked is tracked.
- **F2:** the coefficient path calls `outletControlFactor(field)` without `currentDay`, so the growth of retention (0.35 → 0.6) never reaches the coefficient; only the soil-water surplus path sees it.
- The two retention applications use opposite signs on the excess threshold (`tileDrainageForSoilWater` lowers the threshold with retention while `updateSoilWithFlux` scales gravity drainage by `1 - retention`). Net drainage is still lower for a controlled outlet because the reduced coefficient caps the tile term, but the internal inconsistency is worth reconciling.

## How to fix

Pass the clock day into `effectiveDrainageCoefficientMmPerDay`/`outletControlFactor`, derive the blocked throttle from persisted blocked-day and ponding state, and give the two retention applications one sign convention. Do not change the published design coefficient constants to make the lens pass.
