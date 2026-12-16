# Stage 3 - Realized rain versus anchor

## What works (source-verified)

- Daily rain is a calibrated draw: `wetStateForDay` decides wet/dry from
  `WET_DRY_MARKOV` scaled by `WET_REGIME_PROBABILITY_MULTIPLIER` (dry 0.65,
  normal 1, wet 1.35) through `wetProbability`; a wet day draws
  `gammaPrecipMm(band, seed, day)` from `PRECIPITATION_GAMMA` (summer
  convective 0.65 shape / 18.2 mm scale; spring stratiform 0.88 / 9.5) scaled so
  its mean matches the month's normal, factor clamped to `[0.2, 3]`
  (`dailyWeather`, weather.ts lines 440-457). `validateDailyWeather` bounds the
  result.
- `amesPrecipitationAnchorGapForSeason(realizedMm, dayOfYear)` measures the gap
  against the pro-rated 959 mm anchor and is published in observation.
- `amesPrecipitationAnchorGapMm()` is the annual anchor-vs-live-normal delta.

## Gaps for an agent

- **The live generator targets 805 mm, not the 959 mm anchor.**
  `MONTHLY_NORMALS` (weather.ts line 240) sums to 805 mm and
  `LIVE_NORMAL_ANNUAL_PRECIP_MM` is exactly that sum; `dailyWeather` scales the
  Gamma mean to those monthly normals. In an average year the published
  `seasonAnchorGapMm` therefore reads about -154 mm even under a neutral
  regime - a systematic bias that makes "is it actually dry?" undecidable
  (High).
- The anchor is pro-rated linearly by day although precipitation is seasonal,
  so the gap is distorted mid-season (Medium).
- `amesPrecipitationAnchorGapMm` names no caller other than observation and
  tests; it is a reporting helper, not a gate (correct, but worth knowing).

## Fixes

- In `dailyWeather`, normalize `MONTHLY_NORMALS` to
  `AMES_ANCHOR.annualPrecipitationMm` before use (keep the monthly shape), or
  publish both totals and label the gap `liveNormalVsAnchorMm` rather than a
  realized-vs-anchor claim.
- In `amesPrecipitationAnchorGapForSeason`, compare against cumulative monthly
  normals through `dayOfYear` instead of a linear pro-rate.

## Verdict

**Functional** (rain is real and seeded) but the anchor comparison is
**not yet a trustworthy drought detector**.
