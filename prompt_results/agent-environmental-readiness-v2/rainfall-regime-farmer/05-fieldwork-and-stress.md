# Stage 5 — Fieldwork and stress effects

## Scope

Rain-driven trafficability and crop water stress change real daily decisions.

## What works (`source-verified`, `runtime-probed`)

- `agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves local weather
  (`weatherForField`) and applies precipitation and `et0` at quarter-day scale
  to `soil.ts#updateSoilWithFlux` (with flood/drainage/tile terms).
- `soil.ts#isTrafficable` / `soilTrafficabilityReason` gate work on:
  - `temperatureC < 2` → `'frozen'`
  - plant-available water fraction ≥ `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`
    (0.85) or WFPS ≥ `TRAFFICABILITY_MAX_WFPS` (0.75) → `'saturated'`
- `agronomy.ts` recomputes `trafficable` per tick from `isTrafficable`, and
  `get_field_status` exposes `trafficable`, `trafficabilityReason`,
  `waterFilledPoreSpace`, `soilWaterMm`.
- Work windows (`work-windows.ts#assessWorkWindow`) combine trafficability,
  smoke and lightning; `get_observation.weather.workWindow` and
  `workWindowForecast` expose the verdicts; `manage_work_windows` reads them.
- Water stress: `soilWeatherFlux.waterFlux.evapotranspirationMm` feeds
  `agronomy.ts#etWaterQualityFactor` →
  `yield.ts#etDeficitYieldFactor` (`1 - Ky * (1 - ETa/ETm)`), for which
  `WATER_STRESS_KY` and `waterStressStageFor` are in `yield.ts`.
  `get_field_status` exposes `waterStressKy` and `waterStressKyStageFallback`.

## What is broken or missing

- **Low — rain-driven trafficability rarely binds.** A seed-1 loam soil-only
  sweep (4 ticks/day, `updateSoilWithFlux`) produced 1 saturated tick out of
  1,460; frozen ground ruled 360. The wet threshold (85% PAW / 75% WFPS) is
  rarely reached. The project documentation says "~95% field-capacity wet
  threshold", which does not match the constants. (F-10)
- **Low — the observation has no forecast-driven saturation warning**: the
  agent sees today's `trafficabilityByFieldId`, but not "forecast p90 rain will
  close this field tomorrow". The 3-day `workWindowForecast` carries
  smoke/lightning verdicts, not rain-driven saturation. (F-10)
- **Not a wall, but a caveat — water stress needs a stand.** The Ky readout is
  only attached to a field when `cropStand` exists; bare fields show
  `soilWaterMm`/WFPS but no projected water-stress channel.

## Fixes

- Reconcile the threshold vs documentation: either make `lat.md/weather.md`
  state 85% PAW / 75% WFPS, or lower the gate if the rainfall lens needs
  rain-driven trafficability.
- Add a forecast-based trafficability warning to `workWindowForecast` using
  `forecastWeatherWithConfidence(...).confidence.precipMm.p90` plus current
  soil water.
- Surface `waterStressKy` and the `etDeficitFactor` projection for the current
  stand in `get_field_status` (already partly present — verify it renders on
  the field row, not only on the observation detail).
