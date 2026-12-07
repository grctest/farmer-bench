# Stage 1 — Orientation

Can the agent see wind direction, field locations and a hail threat before
impact?

## Tools on offer

- `get_field_status` and the weather view (`observe-views.ts#projectWeatherView`)
  expose `windMs`, `windDirectionDeg` and the daily record.
- `get_weather_forecast` (`forecastWeather`) gives 0–7 day outlooks with
  intervals.
- `get_events` (`registry/events.ts`) lists recorded events with stage; the
  hail event is a catalog event (`lat.md/weather.md#Seed and rate authority`,
  hail annual rate 0.20).
- Per-field microclimate is readable and writable via
  `set_field_microclimate` (`registry/quotes.ts:982`) and is reflected in
  `fieldWeatherProfileForField`.

## What works

- Wind speed and direction are first-class daily values
  (`DailyWeather`, `weather.ts`), so the agent has the inputs that orient a
  swath.
- Field centroids are deterministic from the field id
  (`fieldLocationFromId`, `weather.ts:1499`), so "where is this field" is
  answerable.
- The hail event is catalogued and its severity maps to a regional intensity
  band (`HAIL_EVENT_INTENSITY`, `crop-zones.ts:1441`).
- Alerts: hail damage is surfaced through `observe-alerts` (the prompt notes
  H-04 hail damage alert as resolved).

## What is broken or missing for an AI agent

- **No swath threat read.** Nothing in the observation surface reports the
  swath's perpendicular offset, width or the field's position relative to it;
  the agent would have to recompute `hailSwathIntensity` itself from seed and
  day, which it cannot (the seed is not a tool argument in the observation).
- **Wind direction defaults to 90° when absent.** `hailSwathIntensity` uses
  `windDirectionDeg ?? 90`, so a missing direction silently orients every swath
  east–west rather than reporting uncertainty.
- **Field location is hidden by default.** The centroid is derived, not
  surfaced in `get_field_status`; the agent only sees it indirectly.

## Fix

1. Add a `hailOutlook` block to the weather observation: active hail severity,
   swath centre/width in metres, per-field `swathIntensity01`, and the wind
   vector used.
2. Require an explicit direction (or expose "unknown") instead of defaulting to
   90°.
3. Surface each field's resolved `locationM` and `hailRiskMultiplier` in
   `get_field_status`.
