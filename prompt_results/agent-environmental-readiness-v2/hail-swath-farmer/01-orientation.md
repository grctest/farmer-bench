# Stage 1 - Orientation

Question: does the agent see wind direction, field locations and a hail threat before impact?

## Tools

- `get_field_status` / `get_fields` (`tools/registry/observability.ts`, `registry/observe.ts`): per-field stand read including `hailDamagePct`, `hailReplantRecommended`, `deathCause`, stage and quality. It does not show the storm geometry.
- `get_field_microclimate` (`tools/registry/observability.ts`, order 1.9x, read-only): returns each field's persisted `profile` (resolved `locationM`, `hailRiskMultiplier`, frost pocket, elevation, drydown), local versus regional rain/temperature/wind and the work-window verdict. It does not report swath position or hail exposure.
- `get_weather_forecast` / `weather` observation (`observe-views.ts#projectWeatherView`): temperature, precipitation, wind and work windows. **No hail probability or threat is forecast.**
- `get_climate` (`tools/registry/advanced-systems.ts`): the multi-year regime only.
- `get_events` / `get_events_summary`: recorded hail events with stage/magnitude once they exist.
- `get_replant_advice` (`tools/registry/observability.ts`): publishes `hailReplantRecommended` from persisted stand damage.

## What the agent can know

1. Wind direction for the day is visible through the weather read (`windMs`, `windDirectionDeg` in the observation/forecast path) and is the same seeded direction the swath uses by default.
2. Field locations are visible as the resolved microclimate `locationM` (hash-derived from the field id unless set), so an agent can reason about relative positions.
3. A hail event is visible only once it exists: `get_events` shows the active record (2-tick window), and the hail alert/inbox notice appears after the hit.
4. The only forward warning is the staged watch/warning notice from `events.ts#stagedEventNotices`; for a 2-tick event its lead is `max(4, ceil(2*0.25)) = 4` ticks = one day. There is no hail field in the 7-day forecast.

## Gaps

- No hail threat in the forecast (HS-06): an agent cannot pre-position a crew or delay a vulnerable planting more than a day ahead.
- `get_field_microclimate` is the tool the hail alert points at, but it does not publish swath geometry or a hail exposure number (HS-11).
- The per-field `hailDamagePct` readout is unit-inconsistent (HS-01), so the orientation read can overstate damage by 100x and always looks severe.

## Stage verdict

Exposed: wind and field location yes; hail threat only after the event or one day ahead. Reachable: yes. Functional: partially.
