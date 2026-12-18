# Stage 1 - Orientation

## What works (source-verified)

- `DailyWeather` carries continuous wind speed (`windMs`) and direction
  (`windDirectionDeg`), documented as "Direction the wind blows toward,
  degrees clockwise from north" (weather.ts 104-135).
- `get_weather_forecast` publishes 1-7 day point forecasts with confidence
  bands (registry/observe.ts 497-560); `get_climate` publishes the regime and
  `get_field_status` / `get_observation` carry today's weather.
- Neighbours persist `distanceKm` and a compass `bearing` (community-state.ts
  20-34), and `communityReport` / `get_drift_risk` publish them.
- `driftGeometry` per field is now part of the observation context
  (observe-views.ts 797-864, 1036-1038, 3922) with wind, hard-coded 30 m base
  buffer, wind-widened setback, nearest-target distance, deposition factor and
  a `windTowardSensitive` flag.

## Gaps for an agent

- The two direction fields in one `driftGeometry` row disagree: the
  deposition factor treats `windDirectionDeg` as "toward", while
  `windTowardSensitive` treats it as "from" (WD-H1).
- Wind read in observation is regime-adjusted; the gate, `get_drift_risk` and
  settlement read raw `dailyWeather` (WD-M6).
- No readout names every sensitive neighbour with its downwind alignment; the
  row only covers the nearest sensitive target and excludes crop-matched farm
  neighbours that settlement can charge (WD-M5).
- Without a run seed the observation falls back to wind 0 / direction 0, which
  makes north the directional default (no seeded-wind fallback on this path;
  only `hailSwathForDay` has one, weather.ts 1599-1601).
- `driftGeometry.enablingTool` points at `manage_work_windows`, not the
  drift-specific `get_drift_risk` (WD-M8).

## Verdict

**Exposed** for wind speed, direction and neighbour geometry; **not fully
functional** as a decision surface because the direction convention and the
weather authority are not shared. See WD-H1, WD-M5, WD-M6, WD-M8.
