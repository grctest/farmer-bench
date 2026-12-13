# Stage 1 - Orientation

Does the agent see soil water content, recent rainfall, ET demand and the forecast dry
spell before deciding what to plant?

**Status: works through the observation and forecast surface; `get_climate` remains a
regime-only read.**

## Source trace

- Soil water: `src/farmbench/engine/observe-views.ts` field blocks publish
  `soilWaterMm`, `soilTemperatureC` and trafficability; `get_field_status`
  (`src/farmbench/tools/registry/observability.ts#getFieldStatus`) publishes
  `soilWaterMm`, `soilTempC`, `waterFilledPoreSpace`, drainage and the field water
  budget view.
- Weather: the weather view publishes today's `tMinC`, `tMaxC`, `precipMm`, `et0Mm`,
  solar, wind and humidity from `src/farmbench/engine/weather.ts#DailyWeather`.
- Forecast: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` gives a
  0-7 day outlook with p10/p50/p90 bands; the observe tool exposes it with the
  uncertainty label (`observe-alerts.ts#publishedForecastBand`).
- Drought arming: the heat/drought extreme pack and `get_extreme_outlook`
  (`src/farmbench/tools/registry/events.ts`) publish the declared trigger and live band.
- `get_climate` reports only the regime and history.

## What works

- An agent can compare stored moisture, today's ET demand and the forecast rain band
  before planting, which is the decision this persona needs.
- Drought conditions are surfaced (drought flag raises ET to 1.5x in
  `settleFieldWeatherAndSoil`), so a dry spell is not invisible.

## Gaps

- `get_climate` carries no soil moisture, ET or dry-spell fields; orientation relies
  on the observation and forecast tools instead.
- Forecast skill decays with horizon (`forecastErrorScale = 0.05 + 0.12 * horizon`),
  so a 7-day dry-spell read is banded, not exact; the observation publishes the band,
  which is honest.

## Verdict

Exposed and reachable. Read the observation/forecast tools, not `get_climate`.
