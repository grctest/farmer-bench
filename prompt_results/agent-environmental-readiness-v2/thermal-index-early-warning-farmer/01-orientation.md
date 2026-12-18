# Stage 1 - Orientation

## What works (source-verified)

- Daily weather (tMax/tMin, humidity, wind, precipitation) is in the
  observation weather view and in `get_weather_forecast` for up to seven days
  (`src/farmbench/tools/registry/observe.ts:497-623`); herd status shows welfare
  band, health, feed/water reserve and care state.
- The observation projects thermal values per herd: `thi`, `windChillC`,
  `heatDanger`, `coldDanger` and `thermalThreshold`
  (`src/farmbench/engine/observe-views.ts:4153-4176`). `get_herd_status` projects
  `thi`, `windChillC`, `heatDanger`, `coldDanger`, `heatThreshold`,
  `coldThreshold` and `shelterKind`
  (`src/farmbench/tools/registry/foundation.ts:590-614`).
- `get_climate` gives the active regime, and `get_livestock_guide` gives the
  dairy cycle, TMR components, current tMax/tMin forecast and prerequisites
  (`src/farmbench/tools/livestock/livestock.ts:29-84`).
- The weather forecast carries humidity and wind bands, so an agent *can*
  compute THI/wind chill itself if it knows the formulas.

## Gaps for an agent

- The danger booleans are bare booleans: no adjacent enabling tool, severity or
  margin field (Medium, M2). A heat margin is computable from `thi` minus
  `thermalThreshold`, but the cold threshold is absent from the observation
  (only `get_herd_status` publishes it).
- `heatDanger` is a dry-bulb rule equivalent to `tMaxC >= 32`, so it disagrees
  with the published THI and with the THI-80 convention an agent may know
  (High, H1).
- The livestock guide publishes no THI, wind-chill or danger thresholds
  (Low, part of M2's delivery gap).

## Verdict

**Exposed and functional**, with the heat semantics in H1 and the delivery
gaps in M2 as the caveats.
