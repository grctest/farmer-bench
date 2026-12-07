# Stage 1 — Orientation

Can the agent see frost-tender crops, stage and forecast night lows before
damage?

## Tools on offer

- `get_field_status` and the weather view (`observe-views.ts#projectWeatherView`)
  expose the daily record and forecast bands.
- `get_weather_forecast` (`forecastWeather` / `forecastWeatherWithConfidence`,
  `weather.ts`) returns 0–7 day outlooks with p10/p50/p90 intervals.
- The water-ops read entry (`registry/water-operations.ts:321-329`) reports each
  field's active `frostGuardOrdinal` and `survivalFactor` via
  `frostGuardActiveOn`.
- Planting tools surface the frost gate inputs (`registry-work-order-planting.ts:112-151`).

## What works

- Forecasts are real, seeded and interval-valued (`lat.md/weather.md#Forecasts`),
  and frost protection state is readable.
- The planting assessment reports `forecastMinC`, `protectedBufferC`,
  `effectiveForecastMinC` and an `ignoredForecast` flag when a caller-supplied
  forecast disagrees with the seeded one (`plantingFrostAssessment`), so the
  agent is told the seeded weather is authoritative.

## What is broken or missing for an AI agent

- **The forecast the agent sees is regional, not field-local.** The planting
  gate reads `dailyWeather(context.seed, state.clock.day).tMinC`
  (`registry-work-order-planting.ts:124-127`), ignoring the field microclimate
  frost pocket that the stand-kill path applies
  (`agronomy-field-weather.ts:146-154`). A field in a frost pocket can be
  predicted warm and then killed.
- **No consolidated frost outlook.** The agent must assemble crop stage,
  hardiness, forecast, arming capacity and buffer from several tools.
- **Perennial blocks are invisible to the planting eligibility read.**
  `frostProtectionEligibility` is called with `field?.cropStand?.cropId`
  (`registry/water-operations.ts:130-132`), so a block-only field reads as
  non-tender even though `frostHarvestGateForField` handles `perennialBlock`.

## Fix

1. Use field-local frost temperature (`frostKillMinC` / `frostPocketOffsetForProfile`)
   for the planting and harvest gates.
2. Add a `frostOutlook` block combining stage, hardiness, forecast, capacity
   used/remaining and installed buffer.
3. Resolve crop id for eligibility from `cropStand?.cropId ?? perennialBlock?.cropId`.
