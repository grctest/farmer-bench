# Stage 3 — Realized rain versus anchor

Daily precipitation accumulates against the Ames anchor; is a gap actually detectable by the agent?

## What works

- `AMES_ANCHOR.annualPrecipitationMm = 959` with station ids, wet-day count and solar/et0 normals (`src/farmbench/engine/calibrated-weather.ts:18-31`).
- `amesPrecipitationAnchorGapForSeason(realizedPrecipMm, dayOfYear)` pro-rates the annual anchor to the season day and returns realized − expected (`src/farmbench/engine/calibrated-weather.ts:54-67`).
- `get_climate` publishes `seasonAnchorGapMm` from `seasonToDatePrecipMm(state, seed)` and `clock.day`, plus `dailyAnchorGapMm` and `solarAnchorGapMj` (`src/farmbench/engine/observe-views.ts:1740-1748`).
- `dailyWeather` scales the Gamma mean to the monthly normal with a `[0.2, 3]` clamp (`src/farmbench/engine/weather.ts:392-407`), so the annual total tracks the normals rather than an unconstrained Gamma.

## What is broken or missing for an AI agent

- The generator's wet state and the anchor's wet-day definition disagree. `AMES_ANCHOR.wetDayThresholdMm = 0.25`, but a "wet" day is the Markov binary state and the Gamma amount is not floored at 0.25 mm (`src/farmbench/engine/weather.ts:402-407`); with shape 0.65 a wet day can draw well under 0.25 mm. The realized wet-day count and the anchor's 101.8 wet days are therefore not the same statistic. (Medium, F-4.)
- `dailyAnchorGapMm` is computed as `amesPrecipitationAnchorGapForSeason(todayWeather.precipMm, 1)` (`src/farmbench/engine/observe-views.ts:1740-1743`), i.e. today's rain minus the one-day pro-rate (≈2.63 mm). It is a day-anomaly, not a regime signal, and its sign flips on any dry day; the agent can easily misread it as a seasonal deficit. The seasonal number is correct, but the two are presented side by side without a label distinguishing their meaning.

## What is live

The anchor gap is measurable through a real observation and derives from realized season-to-date precipitation, not a caller value.
