# Stage 1 — Orientation

**Verdict: Exposed and reachable; only partly functional for the light/thermal lens.** `get_field_status`, `get_climate` and the observation weather view resolve to real registered tools and publish solar/GDD/flowering data, but the light-and-thermal inputs needed to plan a sowing date are not in `FieldObservation`.

## Design intent

`lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-domains.md#Schema fallbacks` require observation tools to ground an agent before acting; `lat.md/crops.md#Crop development` expects GDD, vernalization and photoperiod to be legible; `lat.md/weather.md#Daily weather` expects solar and temperature in the daily record.

## Traced caller chain

`get_field_status` → [`tools/registry/observability.ts:435`](../../../../src/farmbench/tools/registry/observability.ts) → `buildObservation` (`engine/observe.ts#buildObservation`) → `projectWeatherView` (`engine/observe-views.ts:1435-1502`) → `projectFieldBlocks` (`:1606-1664`). `get_climate` → `tools/registry/advanced-systems.ts:1794`.

## What works (source-verified)

- Weather view publishes `tMinC/tMaxC`, `et0Mm`, `solarMj`, `windMs/windDirectionDeg`, `relativeHumidityPct`, `amesAnchorGapMm`, `solarAnchorGapMj` and a `heatDome` block with `triggerTempC`/`requiredHotDays` (`observe-views.ts:1450-1502`).
- `FieldObservation` carries `gddAccrued`, `soilWaterMm`, `soilTemperatureC`, `solarMjToday`, `predictedFloweringDay`, `leafWetnessHours`, `infectionPressure`, `waterStressKyStage`, `etDeficitFactor` (`observe.ts:702-824`; populated at `observe-views.ts:1838-1845,2011-2031`).
- `get_field_status` publishes `vernalizationProgress`, `vernalizationSatisfied` and a diagnosis string for a vernalizing stand (`observability.ts:890-928`).
- `[runtime-probed]` Seed `"1"` solar spans 5.4–22.1 MJ/m²/day (mean 15.2); day length at 42.03° N is 8.93 h (winter solstice) / 15.07 h (summer solstice) / 11.99 h (equinox) via `dayLengthHours`. So the world does carry a real, variable light signal.

## What is broken / missing for an AI agent (source-verified)

- No `latitudeDeg`, `dayLengthHours`, `baseTempC`, `upperTempC`, `gddTarget`, `gddFraction` or `photoperiodFactor` in `FieldObservation`; the keys exist only as accepted argument spellings in `input-schema-fallbacks.ts:377-384,1015-1045`.
- `get_planting_thermal_advice` is listed in `input-schema-fallbacks.json#tools` with `cropId/plantingDay`, but a full `src/**` scan finds no `name:` registration or handler — a provider can call a phantom tool.
- `get_climate` is registered but absent from `input-schema-fallbacks.json#tools`, so generated/native tool-callers cannot express it.
- `get_crop_guide` reads the duplicated `ZONE_GDD_TARGETS` table (`tools/registry/observability.ts:1487`, `engine/crop-zones.ts:130`) instead of the crop catalog GDD row.
- The observed `gddAccrued` is `field.gddAccrued` (`observe-views.ts:1619`), incremented even for bare fields (`agronomy.ts:941-944,1059`), not the `stand.gddAccrued` that drives `stageForGdd`.
- No light/thermal alert source: `environmentalReadinessAlerts` (`observe-alerts.ts:919`) covers water/heat/disease but not day-length or GDD pacing.

## How to fix

Extend `FieldObservation` (`observe.ts:702-824`) with `latitudeDeg, dayLengthHours, baseTempC, upperTempC, gddTarget, gddFraction, photoperiodFactor`; populate in `observe-views.ts#projectFieldBlocks` from `field.cropStand` and `dayLengthHours(day, AMES_ANCHOR.latitudeDeg)`. Add `get_climate` to `input-schema-fallbacks.json` and either register `get_planting_thermal_advice` (projected flowering + gate for a proposed sowing day) or delete the JSON entry. Make `getCropGuide`'s GDD target delegate to the catalog. Publish `standGddAccrued` instead of the field accumulator. Add a `lightThermalAlerts()` source naming `plant_field`.
