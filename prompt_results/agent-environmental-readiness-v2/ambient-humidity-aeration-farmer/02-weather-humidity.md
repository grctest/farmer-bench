# Stage 2 — Weather humidity

Question: does humidity actually vary with daily weather?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#relativeHumidityForDay(seed, day, {tMinC,
  tMaxC, precipMm})` derives RH from the seeded daily temperature range and precipitation, and `DailyWeather`
  carries `relativeHumidityPct`. Humidity therefore varies with the same weather agronomy and
  storage use.
- **source-verified** `NEUTRAL_RELATIVE_HUMIDITY_PCT` is the drydown reference and
  `validateRelativeHumidityPct` bounds values, so a bad RH cannot enter state.
- **source-verified** `storageWeather(state, seed)` is the shared resolver the aeration tool uses, so the tool and the observation see the same humidity.

## Gaps

- Aeration reads the day's humidity at the call time; running many aeration hours against one day's RH ignores within-day variation (there is only a daily aggregate).
- If the weather seam is missing, the tool falls back to a neutral humidity (50%) silently.

## Fix

- Record the humidity source on the aeration metadata (`weather` vs `neutral`) and refuse aeration when no weather source exists, so the agent cannot dry grain on an invented 50% RH.
