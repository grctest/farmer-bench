# Stage 1 - Orientation

## What works (source-verified)

- Daily weather carries tMin/tMax, wind, humidity and precipitation
  (`src/farmbench/engine/weather.ts#DailyWeather`), and `get_weather_forecast`
  publishes 1-7 day point forecasts with p10/p50/p90 bands
  (`src/farmbench/tools/registry/observe.ts`:540-570).
- `get_herd_status` now publishes a thermal block from the day's regime-aware
  weather: `thi`, `windChillC`, `heatDanger`, `coldDanger`, `coldThreshold`
  (-12 C) and `shelterKind`
  (`src/farmbench/tools/registry/foundation.ts#herdStatus`:590-613), plus
  water state (`frozenFraction`, `drinkableWaterL`, `heaterEffective`) from
  `waterSystemStatus` (foundation.ts:615-637) and reserve cover days from
  `reserveQualityReport` at the day's real `tMinC` (foundation.ts:384-393).
- `get_winter_ration` reports hay, silage, bedding and frozen-water ration per
  head with `waterHeated` and the enabling tools `manage_livestock`,
  `manage_water_ops` and `move_herd`
  (`src/farmbench/tools/registry/field-work.ts`:1840-1904).
- `get_climate` exposes the active regime and history
  (`src/farmbench/tools/registry/advanced-systems.ts`:2884), and the herd
  detail view publishes bedding dryness/staleness and cold-wet flags
  (`src/farmbench/engine/observe-views.ts`:4200-4232).

## Gaps for an agent

- **Reserve cover days ignore winter demand.** Both `get_herd_status`
  (foundation.ts:384-393) and the alert feed (`reserveAlerts(state)`,
  `src/farmbench/engine/observe-alerts.ts`:3009 with defaults at
  2857-2861 / `src/farmbench/engine/livestock-reserves.ts`:747-749) use the
  catalog summer need, and the alert path assumes +10 C, so feed days are
  overstated by 50-67% in winter and frozen-water/short-cover alerts are
  suppressed (Medium, N4).
- **The 7-day forecast is regime-blind.** `get_weather_forecast` does not pass
  the climate to `forecastWeatherWithConfidence` (observe.ts:552-560), and
  `forecastWeather` only applies the regime when a field id or catalog is
  supplied (weather.ts:635-656), so in a cool regime the forecast runs ~2 C
  warm versus the herd card (Medium, N10).
- **No single winter pressure-vs-supply card.** Feed, bedding, water, shelter
  and heater state are spread across `get_herd_status`, `get_winter_ration`
  and several alerts; there is no "winter readiness" roll-up (Low).

## Verdict

**Exposed and functional** for raw state, and improved since the last audit:
the herd card is now regime-aware and publishes the numeric wind chill. The
winter decision view is still scattered, and its cover-day numbers are
summer-calibrated.
