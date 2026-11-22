# Stage 1 — Orientation

The agent's first question is whether the public read tools let it see wind direction, field locations, and a hail threat before any storm. It sees a regional daily wind value and a generic "Hailstorm" event alert once one fires, but **no field coordinates, no swath forecast, and no per-field exposure** in any observation.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:91-100`) and `get_fields` (`src/farmbench/tools/registry/observe.ts:278-310`) are registered, phase-unrestricted read tools returning field soil/temperature/trafficability/GDD/crop stage and zone summaries. `FieldObservation` (`src/farmbench/engine/observe.ts:172-190`) is the compact projection behind them. [[lat.md/tools#Observations]]
- `get_weather_forecast` (`observe.ts:409-479`) returns 1–7 day temperature/precip central-80% intervals through `forecastWeatherWithConfidence`, with sensor tightening. [[lat.md/weather#Forecasts]]
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1617-1624`) reports the active multi-year regime, bounded history, and catalog definition. [[lat.md/weather#Climate regimes]]
- A live hail event does surface once triggered: `buildObservation` maps active `state.events` to a generic alert with `event.name` ("Hailstorm") and severity (`observe.ts:881-892`), and `state.events` is also projected into `Observation.activity.events` (`:1023,1343,1495`). Events are scheduled from the catalog by `createEventSystem` (`src/farmbench/engine/events.ts:84-143`); hail has `annual_probability:0.08`, `duration_ticks:2` in `src/farmbench/catalog/data/events/events.json`. [[lat.md/events-markets#Events]]
- Tool callers can actually express the arguments: the fallback schema table has concrete keys for `get_field_status` (incl. `field_ids`, `include_zones`), `get_fields`, `get_weather_forecast` (`days`), and `get_insurance_status` (`src/farmbench/tools/input-schema-fallbacks.json`; [[lat.md/tool-domains#Schema fallbacks]]).

## What is broken or missing for an AI agent

- **No field location is published.** The swath math derives position from `fieldLocationFromId(fieldId)` (`src/farmbench/engine/weather.ts:720-732`), a hash of the id into [-5000,5000] m. That centroid never appears in `FieldObservation`, `get_fields`, or `get_field_status`. An agent cannot reason about "which field lies under the band" because the band's coordinate system is hidden.
- **No wind direction in observation or forecast.** `dailyWeather` draws `windDirectionDeg` on the `weather`/day stream (`weather.ts:129-132`) and `fieldWeather` passes it through (`weather.ts:348-394`), but `get_weather_forecast` returns only temperature/precip bands and `FieldObservation` has no wind field. The one place wind is consumed is the *damage* path (`agronomy.ts:1013`), after the fact — not a planning signal.
- **No hail threat before the strike.** There is no `hail` field in `FieldObservation` (`observe.ts:172-190`) and no hail/swath alert source in the ~30-source alert assembly (`:936-969`). The only signal is the generic post-trigger event alert (`:881-892`), which carries no swath footprint, no affected fields, and no intensity.
- **F-06 — no swath or exposure read tool.** No tool exposes `hailSwathIntensity`, `hailRiskMultiplier`, or a per-field exposure score. `get_climate` is climate-regime only; the `severe_hail` calibrated extreme (`calibrated-weather.ts:272-276`) has no caller. An agent cannot choose where to scout based on exposure because exposure is not on the tool surface.
- **F-09 — event firing is unconfirmed on the audit seed.** With `pYear = 0.08`, a fixed-seed 365-day run may have zero hail events. The runtime probe needed to confirm seed 1 was blocked by injected EIO errors (see folder README), so there is no evidence the persona ever sees a storm in its reference year.

## How to fix

1. Add `locationM`, `windDirectionDeg`, `windMs`, `hailThreat01`, and optional `swathExposure01` to `FieldObservation` (`observe.ts:172-190`) and populate them from `fieldWeather`/`hailSwathIntensity` in `buildObservation`, so the agent sees field geometry and forecast exposure before harvest.
2. Extend `get_weather_forecast` (`observe.ts:409-479`) to include wind direction/speed intervals and a hail-risk band derived from the same seeded swath inputs the agronomy tick uses; do not publish hidden truth, only the same deterministic signal the sim uses.
3. Replace the generic event alert with a `hail` alert source in `buildObservation` (`observe.ts:936-969`) naming affected fields and per-field exposure, with an `enablingTool` pointing at `scout_field` / `plant_field replant:true`.
4. Add a seeded assertion that at least one hail event fires inside a 365-day seed-1 run, or raise/publish the catalog probability so the strategy is exercisable in the reference year.

## Evidence

Source-verified caller traces; `observability.ts:91-100`; `observe.ts:172-190,409-479,881-892,936-969`; `weather.ts:129-132,348-394,720-732`; `advanced-systems.ts:1617-1624`; `events.ts:84-143`; `calibrated-weather.ts:272-276`; `input-schema-fallbacks.json`; [[lat.md/tools#Observations]], [[lat.md/weather#Field weather]], [[lat.md/tool-domains#Schema fallbacks]]. Runtime read probe unavailable (environment EIO), see folder README.
