# Stage 3 — Realized rain versus anchor

## Scope

Daily precipitation accumulating against the Ames anchor; is a gap actually
detectable?

## What works (`source-verified`, `runtime-probed`)

- `weather.ts#dailyWeather` emits realized precipitation from the calibrated
  path: `wetStateForDay` gating, Gamma draw via
  `calibrated-weather.ts#gammaPrecipMm`, monthly-normal scaling clamped to
  `[0.2, 3]` and a `MAX_DAILY_PRECIP_MM` cap.
- `field` accumulators are written nightly:
  `weather.ts#nextFieldRainAccumulator` updates `rainMmLast24h`,
  `rainMmLast48h` and `seasonPrecipMm`; `get_field_status` exposes them, and
  `get_field_microclimate` also returns them.
- `observe-views.ts#seasonToDatePrecipMm` sums `weatherForStateRead` from day 1
  to `clock.day` with the persisted climate.
- `observe-views.ts#projectWeatherView` publishes `dailyAnchorGapMm` and
  `seasonAnchorGapMm` using
  `calibrated-weather.ts#amesPrecipitationAnchorGapForSeason`.
- A gap is therefore detectable daily and season-to-date in
  `get_observation.weather` (runtime-probed: seed-1 day 2 showed
  `dailyAnchorGapMm: -2.205`, `seasonAnchorGapMm: -2.211`).

## Calibration evidence

| Metric | Live generator (expected) | Live generator (seed 1) | Ames anchor |
|---|---|---|---|
| Annual precipitation | 805.0 mm | 875.6 mm | 959.0 mm |
| Wet days | 123.7 | 128 | 101.8 |

- `LIVE_NORMAL_ANNUAL_PRECIP_MM` is 805 mm; `AMES_ANCHOR.annualPrecipitationMm`
  is 959 mm; `amesPrecipitationAnchorGapMm()` returns 154 mm.
- `amesPrecipitationAnchorGapForSeason` subtracts the pro-rated **805 mm** live
  normal, not the 959 mm Ames anchor. The code comment deliberately explains
  this (a normal year would otherwise read ~154 mm "behind" by construction).

## What is broken or missing

- **Medium — the agent-visible "anchor gap" is not the Ames anchor.** The
  published field names say anchor, but the baseline is the 805 mm live normal.
  A farmer calibrated to Ames will read a permanent ~154 mm offset. (F-04)
- **Medium — the generator's wet-day count (123.7 expected) exceeds the Ames
  anchor (101.8).** The Markov stationary rate and the Gamma amount scaling
  together reproduce 805 mm over ~124 wet days instead of 959 mm over ~102 wet
  days. (F-04/F-05)
- **Medium — no field-level gap and no dedicated tool.** Only
  `get_observation.weather` carries the gap; `get_field_status` exposes
  `seasonPrecipMm` without the comparison. (F-02/F-08)
- **Low — `amesPrecipitationAnchorGapMm` has no production caller** (only
  `amesPrecipitationAnchorGapForSeason` is used). (F-09)
- **Low — `dailyAnchorGapMm` is `todayPrecip - 805/365`**, i.e. day-1-norm
  expectation, not a true day-of-year normal comparison (monthly normals
  differ by up to ~0.7 mm/day), so early-spring "gaps" are systematically
  shifted.

## Fixes

- Decide the calibration target. If the Ames anchor is the stated goal,
  recalibrate `MONTHLY_NORMALS` (+154 mm total) and the Markov stationary wet
  rate toward 101.8/365, then set `LIVE_NORMAL_ANNUAL_PRECIP_MM` to the new
  total.
- If 805 mm is the intended live normal, rename `seasonAnchorGapMm` to
  `liveNormalGapMm` and add `amesAnchorGapMm` against `AMES_ANCHOR`.
- Use the monthly-normal expectation for `dailyAnchorGapMm`
  (`monthlyNormal.precip / daysInMonth(month)` rather than `805/365`).
- Publish both `seasonPrecipMm` and `seasonAnchorGapMm` on
  `get_field_status` rows; add a `get_climate` season summary.
