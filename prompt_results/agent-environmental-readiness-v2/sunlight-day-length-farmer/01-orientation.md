# Stage 1 - Orientation

Does the agent see latitude/day length, daily solar radiation, GDD progress and per-crop
base temperatures before committing to a planting?

**Status: mostly works through the observation and forecast surface; `get_climate` is
thin.**

## Source trace

- `src/farmbench/engine/observe-views.ts` field blocks publish `dayLengthHours`
  from `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours(clock.day,
  DAYLIGHT_LATITUDE_DEG)`, `latitudeDeg`, `gddAccrued`, and per stand
  `baseTempC`, optional `upperTempC`, `vernalizationFraction`, `photoperiodFactor`,
  `standGddAccrued` and `gddFraction`.
- The weather view publishes `solarMjToday` and the Ames solar anchor gap
  (`amesSolarAnchorGapMj`), backed by `src/farmbench/engine/weather.ts#DailyWeather`.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`)
  publishes field `gddAccrued`, soil temperature, trafficability and the stand stage;
  `get_nutrient_status` adds stand `gddAccrued` and the thermal-time fraction.
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#getClimate`)
  reports only the active regime, history and catalog definition.
- The Ames anchor (`src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`) is a real
  station: 42.03 N, 15.3 MJ/m2/day solar, 9.2 C mean, 1991-2020 normals. Day length
  therefore uses a real latitude, not a placeholder.

## What works

- An agent can read day length, latitude, solar, base temperature and GDD fraction
  from the observation, so it can reason about light before planting.
- The climate regime shift (`growing_season_shift_days`) reaches GDD through
  `agronomy.ts#quarterlyCropGdd` and `phenology.ts#gddForDay`.

## Gaps

- `get_climate` is the tool the prompt names for orientation, but it exposes no day
  length, solar radiation, GDD or base temperature. An agent that calls only
  `get_climate` learns nothing about the light environment (L-4).
- The field `photoperiodFactor` and `vernalizationFraction` are computed with winter
  wheat constants for every crop, including day-neutral ones, so the readout implies
  a response that is not applied (L-3).

## Verdict

Reachable through observation/forecast tools, not through `get_climate`. Add the
light fields to `get_climate` (or link the enabling tool) - see L-4.
