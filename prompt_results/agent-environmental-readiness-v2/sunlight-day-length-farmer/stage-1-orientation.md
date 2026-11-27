# Stage 1 — Orientation

**Exposed & reachable; only partly functional for this lens.** `get_field_status` and `get_climate` resolve to real registered tools, and weather/solar/GDD numbers are present, but the thermal/light inputs the persona needs to plan by are not published.

## Design intent

`lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-domains.md#Schema fallbacks` say observation tools ground the agent before acting; `lat.md/crops.md#Crop development` expects GDD, vernalization and photoperiod to be legible; `lat.md/weather.md#Daily weather` expects solar and temperature in the daily record.

## What works

- `get_field_status` is registered in `src/farmbench/tools/registry/observability.ts:181-190` (previously only a stale fallback entry). `get_climate` is registered at `src/farmbench/tools/registry/advanced-systems.ts:1667-1698`.
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:1179`) publishes a weather view with `tMinC/tMaxC`, `et0Mm`, `solarMj`, `amesAnchorGapMm`, `solarAnchorGapMj` and a heat-dome block (`observe.ts:904-942`; populated at `observe-views.ts:1000-1051`).
- `FieldObservation` carries `gddAccrued`, `soilWaterMm`, `soilTemperatureC`, `solarMjToday`, `predictedFloweringDay`, and (when present) `floweringHotDays`, `waterStressKyStage`, `etDeficitFactor` (`observe.ts:124-192`; `observe-views.ts:1146,1229,1292-1303`).
- Daily solar is now seeded/cloud-coupled and scaled to `AMES_ANCHOR.solarMjPerM2PerDay` (`weather.ts#dailyWeather:318-364`, `calibrated-weather.ts#AMES_ANCHOR:17-30`), so a sunny vs cloudy day produces different observed radiation.

## What is broken / missing for an AI agent

- No `dayLengthHours`, `latitudeDeg`, `baseTempC`, `upperTempC`, `gddTarget`, `gddFraction`, `vernalizationFraction` or `photoperiodFactor` reaches `FieldObservation` despite these keys existing in `ALL_TOOL_ARG_KEYS` / `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:106-117,552-587`). They are accepted argument spellings, not produced outputs.
- `get_planting_thermal_advice` is listed in `input-schema-fallbacks.json` (`tools` map) with args `cropId/plantingDay`, but no tool handler is registered anywhere in `src/farmbench/tools/**` — a provider can advertise/call a nonexistent tool.
- `get_crop_guide` returns a GDD target from the duplicated `ZONE_GDD_TARGETS` table (`registry/observability.ts:737-750`; `crop-zones.ts:111-127`) rather than the catalog GDD row, and gives no base temperature or vernalization/photoperiod requirement.
- `get_climate` is registered but absent from `input-schema-fallbacks.json`, so native tool-callers cannot express it through the generated schema.
- `gddAccrued` shown to the agent is `field.gddAccrued` (`observe-views.ts:1146`), which is incremented even for bare fields (`agronomy.ts:815`) and is not the `stand.gddAccrued` that drives `stageForGdd` (`phenology.ts:356-364`).
- No alert source mentions day length, solar, GDD target, base temperature, vernalization or photoperiod; `environmentalReadinessAlerts` (`observe-alerts.ts:738-880`) covers waterlogging, erosion, heat, water stress, etc., but not the light/thermal calendar.

## How to fix

Extend `FieldObservation` (`observe.ts:124-192`) with `latitudeDeg`, `dayLengthHours`, `baseTempC`, `upperTempC`, `gddTarget`, `gddFraction`, `vernalizationFraction`, `photoperiodFactor`, and populate them in `observe-views.ts:1267-1304` from `field.cropStand` plus `dayLengthHours(day, AMES_ANCHOR.latitudeDeg)`. Source the GDD target from the crop catalog (or make `ZONE_GDD_TARGETS` delegate to it). Register a `get_planting_thermal_advice` read tool in `events`/`observability` that projects flowering day and thermal gate for a proposed sowing day, and add `get_climate` to `input-schema-fallbacks.json`. Replace the observed `gddAccrued` with `stand.gddAccrued` (or add `standGddAccrued`). Add a `lightThermalAlerts()` source naming `plant_field` as `enablingTool`.

Citations: [[lat.md/tool-catalog#Observation and memory]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/crops#Crop development]].
