# Stage 1 — Orientation

Does the agent see latitude/day length, daily solar radiation, GDD progress and
per-crop base temperatures?

## What is supposed to happen

`lat.md/weather.md` → "Daily weather" and `lat.md/crops.md` → "Crop
development": `get_climate` / `get_field_status` should expose day length,
today's solar radiation, accumulated GDD and stage, and the crop's base
temperature so planting and stage timing can be reasoned about.

## What the code does

- Daily weather carries `solarMj` among `DailyWeather` fields
  (`src/farmbench/engine/weather.ts#DailyWeather`, field at line 66). Solar is
  generated and anchored to Ames in
  `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`
  (`solarMjPerM2PerDay: 15.3`, line 28).
- Day length is `src/farmbench/engine/agronomy.ts#dayLengthHours(dayOfYear, latitudeDeg)`
  using a standard declination formula.
- Climate/weather view fields are assembled in
  `src/farmbench/engine/observe-views.ts` (day length at line 1946, solar at
  1723 and 2243, `solarAnchorGapMj` at 1748 via `amesSolarAnchorGapMm`).
- Per-crop base temperature lives on the stand (`baseTempC`) and is consumed by
  `gddForDay` (`src/farmbench/engine/phenology.ts#gddForDay`).

## What works

- The agent can read `dayLengthHours`, today's `solarMj`, the solar anchor gap,
  GDD progress and stage from the observation views.
- The solar baseline used for crop development defaults to the same Ames anchor
  (`cropSolarForDay`, agronomy.ts:298), so the read and the simulation share an
  anchor.

## Gaps for an AI agent

- **Two latitudes.** Day length uses `DAYLIGHT_LATITUDE_DEG = 42`
  (`agronomy.ts:259`) while the solar anchor uses `AMES_ANCHOR.latitudeDeg =
  42.03` (`calibrated-weather.ts:20`). Small, but it is two sources of truth for
  the same location (finding S-03).
- The agent sees day length but not the *critical* day length of the crop in the
  field-status payload, so it cannot tell whether photoperiod is currently
  gating without knowing catalog internals.

## Fix direction

- Derive `DAYLIGHT_LATITUDE_DEG` from `AMES_ANCHOR.latitudeDeg`.
- Publish the crop's `criticalDayLengthHours` and current photoperiod factor in
  field status.
