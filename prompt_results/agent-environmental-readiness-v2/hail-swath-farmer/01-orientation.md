# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` publishes each field's hail telemetry (`hailDamagePct` on
  the stand, agronomy line 1974-1976), microclimate profile (hail risk
  multiplier, location when set) and soil/crop state.
- `get_climate` gives the regime, and `get_weather_forecast` gives 1-7 day
  forecasts including wind speed and direction (`DailyWeather.windDirectionDeg`),
  the inputs the swath draw uses.
- Active hail events are visible through the event tools
  (`src/farmbench/tools/registry/events.ts#eventsToolEntries`) with severity and
  affected systems.

## Gaps for an agent

- The field centroid (`fieldLocationFromId`) and the day's swath centre/width
  are not published, so the agent cannot compute which fields will be under the
  swath from a forecast wind (Medium, shared with stage 2).
- Hail event severity is published but the map from severity to regional
  intensity (`HAIL_EVENT_INTENSITY`) is engine-internal (Low).

## Verdict

**Exposed and functional** for threat and realized damage; geometry is hidden.
