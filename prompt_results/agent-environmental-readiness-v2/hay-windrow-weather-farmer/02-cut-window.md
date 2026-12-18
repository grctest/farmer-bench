# Stage 2 — Cut window

**Question.** Does the cut start derive moisture from seeded weather rather than a
caller-declared quality label?

Design intent: `lat.md/crops.md#Forage enterprise` — "weather-driven windrows";
`lat.md/weather.md#Daily weather` — seeded rain/humidity are the exogenous truth;
`lat.md/environmental-systems.md#Environmental readiness integration` — calibrated
effects settle in a 365-day run. The cut must not be a caller label.

## What works (source-verified)

- `src/farmbench/engine/forage.ts#beginForageCut` reads `dailyWeather(seed, clock.day)`
  and computes `moisturePct = round(clamp(68 + (weather.relativeHumidityPct - 70) *
  0.25, 55, 88))`. Moisture is therefore **seeded-weather-derived**, not caller-supplied.
  `qualityPct` comes from `FORAGE_CROPS[cropId].baseQuality * standQuality`, where
  `standQuality` is the persisted `CropStand.cumulativeQuality`.
- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` validates the
  operation against `FORAGE_OPERATIONS`, validates `cropId` with `isForageCropId`, and
  passes only `kind/operation/cropId/storageId` in `effectData` — no moisture or quality
  label reaches the engine. `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`
  re-checks `isForageCropId(effectData.cropId)` before calling `beginForageCut`, with the
  settlement `seed` (`src/farmbench/engine/crop-operations.ts:1647-1654`). So a forged
  caller label cannot mint a wet/dry windrow.
- `forageCutBlockReason` enforces real eligibility: matching stand or measured pasture
  biomass (`forageSourceMatches`), positive yield and quality, cut acreage within the
  source acres, one cut per crop-year (`lastForageCutYearIndex`), a 24-record cap, and a
  conflicting-work-order check in the tool. Mow orders also pass through
  `createOperationWorkOrder` → `workWindowGateForOrder` (outdoor verdict + trafficability).
- `forageCutWindow` (three-day dry-window rule) is exposed to the agent in status, and
  `lat.md/crop-operations.md` publishes the priced early-cut premium (1.08 decaying
  0.015/day to 0.75; 15% rain haircut) through `foragePriceFactor`.

## Broken / missing for an agent

1. **[Medium] The cut-moisture model ignores rain and heat/VPD and contradicts its own
   published band.** `beginForageCut` uses only the **cut day's** relative humidity in a
   linear formula clamped to 55–88%. It does not use the days before the cut, rain on the
   cut day, temperature or VPD. `src/farmbench/engine/harvest-moisture.ts#estimateHayHarvestMoisturePct`
   is a purpose-built, humidity/VPD/rain-aware estimator over four prior weather days;
   its only production caller is the **other** forage path,
   `src/farmbench/engine/crop-completion.ts:634` (`harvest_crop use:"forage"`). The
   `manage_forage` windrow seam never calls it. As a result `FORAGE_CROPS.alfalfa.cutMoistureBandPct`
   ([20,30], from catalog `typical_harvest_moisture_pct`) is published to the agent but
   no windrow can ever start there — every cut starts at 55–88%. This is a direct
   doc/code mismatch on the central mechanism of this lens. See F3.
2. **[Medium] The cut-window projection is perfect foresight.** Both the status read and
   `buildObservation` feed `dailyWeather` future days into `projectForageWindrows`, giving
   an exact `daysToBaleWindow` and `rainRiskDays` rather than the banded forecast described
   in `lat.md/weather.md#Forecasts`. See F2.
3. **[Low] Caller-supplied `moisturePct`/`qualityPct` are silently dropped.**
   `createOperationWorkOrder`'s `ignoredArgs` list
   (`src/farmbench/tools/registry-work-orders.ts:1313-1331`) only mentions
   `conditionGain`/`implementWidthM`/`speedKmh`; forage moisture/quality arguments are
   neither used nor disclosed as ignored. See F6.
4. **[Medium] Windrow crop coverage is narrow.** `FORAGE_CROPS` has only `alfalfa` and
   `cover_mix`; `forageSourceMatches` accepts an alfalfa stand or one of
   `COVER_FORAGE_STANDS = {cover_mix, clover, vetch, cereal_rye}`. The last three are not
   plantable crop ids (no `src/farmbench/catalog/data/crops/*.json` row), so the windrow
   seam effectively serves alfalfa and cover_mix only. `manage_pasture action=cut`
   (`field-work.ts:1605-1684`) can mint `hay`/`silage` from any pasture field but bypasses
   windrow, Night cure, bale provenance, lab test and combustion entirely. See F4.

## Fix

- In `beginForageCut`, derive cut moisture through
  `estimateHayHarvestMoisturePct` using the four prior days from `weatherForStateRead`
  (seed/regime aware) and the catalog `ideal`/`safe`/`typical` bands; remove the
  hardcoded `68 + (RH-70)*0.25` clamp or relabel the published `cutMoistureBandPct`
  to the actual windrow-start band so the two agree.
- Route the status/observation forecast through `forecastWeatherWithConfidence` and
  pass its point values to `projectForageWindrows`, publishing confidence beside
  `daysToBaleWindow`.
- Add `moisturePct`/`qualityPct` (and any other unused caller labels) to the forage
  schedule branch's `ignoredArgs`.
