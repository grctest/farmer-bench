# Stage 1 - Orientation

What the agent must be able to see before planting into a rain-prone window:
recent rain, soil temperature, soil water/trafficability and a forecast.

Design basis: `lat.md/weather.md#Daily weather` and `#Forecasts`,
`lat.md/land-water.md#Drainage`, `lat.md/spatial-realism.md#Field zones`.

## What works (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`,
  lines 575-700) publishes per field: `trafficable`, `soilWaterMm`, `soilTempC`,
  soil texture/N/P/K/pH, `trafficabilityReason` from
  `src/farmbench/engine/soil.ts#soilTrafficabilityReason`, `waterFilledPoreSpace`,
  `rainMmLast24h`, `rainMmLast48h` and `seasonPrecipMm`. The rain accumulators are
  written by `src/farmbench/engine/weather.ts#nextFieldRainAccumulator` on the
  Night agronomy pass (`src/farmbench/engine/agronomy.ts`, line 1564-1566).
- `get_field_microclimate` (observability.ts lines 2375-2447) publishes the same
  `rainMmLast24h`/`rainMmLast48h`/`seasonPrecipMm`, the resolved microclimate
  profile and local versus regional weather, plus the work-window verdict.
- Trafficability is a real gate, not a label: `soilTrafficabilityReason` returns
  `frozen` below 2 C, `saturated` at 85% plant-available water or WFPS >= 0.75,
  else `trafficable` (`src/farmbench/engine/soil.ts`, lines 404-475), and
  `isTrafficable` is the same predicate (line 684-686). `plant_field` refuses an
  untrafficable field unless `trafficOverride` is passed
  (`registry-work-order-planting.ts`, lines 886-896 and 1840-1850).
- Forecasts are bounded, seeded views: `src/farmbench/engine/weather.ts#forecastWeather`
  requires a horizon of 0-7 days and perturbs truth with
  `forecastErrorScale = 0.05 + 0.12 * horizonDays`; the p10/p50/p90 band is
  published by `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` and
  is available through `get_weather_forecast` and the field `weatherOutlook`.
- `get_climate` reads the active regime and bounded history
  (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`).

## Gaps for an agent

- The crusting threshold (25 mm in 48 h) and the current 48 h total are not shown
  together anywhere. `get_field_status` shows `rainMmLast48h` but not the crust
  threshold or the texture applicability; `get_replant_advice` shows a loss but
  not the rain or texture it used (see 04 and M2).
- Rain accumulators are Night-written, so within a day they describe up to
  yesterday's total plus today's field rain only after the Night pass. The
  forecast band is the only forward view; nothing joins the two.
- Trafficability is a flag without a reopen projection: the readout does not say
  when the field becomes workable again (drainage coefficient is shown
  separately as `effectiveDrainageMmPerDay`, but no projected reopen day is
  derived from it).
- Zone rows on `get_field_status` (lines 549-557) carry only `zoneId`, `acres`,
  `cropId` and `yieldPotentialPct` - no stand stage, population, emergence or
  crust state (see H1). Re-audit correction: zone stand fields are not wholly
  unexposed - `get_crop_guide` returns `strips[].cropStand` from `zone.cropStand`
  (observability.ts lines 1902-1920) and `get_nav_breakdown` zone lines carry
  stage/GDD/quality in their `cause` text (zone-observability.ts lines 190,
  231). What is missing is a purpose-built zone stand/emergence/crust readout;
  `get_zone_detail` still reports the field stand's stage (line 1344), which is
  `null` on every zoned field.
- Trafficability is a real gate, but per `lat.md/weather.md#Work windows` the
  wet threshold is rarely reached in the shipped seed profiles, so heavy rain
  usually does not block planting; crust risk therefore stays live even when
  the field is trafficable.

## Verdict

Orientation is **exposed and functional** for field-level weather, soil and
trafficability. It is incomplete on forward crust risk and on zone-level stand
state, not broken.
