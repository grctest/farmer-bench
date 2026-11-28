# Stage 3 — Realized rain versus anchor

Daily precipitation must accumulate against the Ames anchor so a gap is detectable.

**Design intent:** `lat.md/weather.md#Daily weather` publishes the 959 mm Ames annual normal and the wet-day threshold; `lat.md/environmental-systems.md#Environmental readiness integration` expects weather effects to settle and be observable in a 365-day run.

**What works (source-verified + runtime-probed):** `AMES_ANCHOR` and `LIVE_NORMAL_ANNUAL_PRECIP_MM` feed `amesPrecipitationAnchorGapMm` (`calibrated-weather.ts:34-41`); `amesPrecipitationAnchorGapForSeason` (`:54-67`) pro-rates the anchor to day `d`. Runtime probe at day 182 with 400 mm realized returned −78.2 mm, confirming the signed, day-prorated gap. `dailyWeather` scales Gamma draws to monthly normals (`weather.ts:337-353`), and `nextFieldRainAccumulator` (`weather.ts:103-119`) updates `field.seasonPrecipMm` in `agronomy.ts:1061`.

**Previously reported now resolved:** the old H-1 ("weather view compares one day's rain to a cumulative expectation") no longer reproduces. `observe-views.ts:1502-1509` now emits `dailyAnchorGapMm` from `todayWeather.precipMm` at day 1 and `seasonAnchorGapMm` from `seasonToDatePrecipMm(state, seed)` at `clock.day`; the helper `seasonToDatePrecipMm` (`:1440-1457`) sums `weatherForRunDay` per elapsed day. The field view also uses `field.seasonPrecipMm` (`:1882-1888`). The anchor-gap helper now has production callers, resolving the "no production caller" part of old M-1.

**What is broken (source-verified, Medium):** the gap is only exposed inside `buildObservation`; there is still no dedicated read tool returning realized mm, expected mm, signed precipitation gap and solar gap (F-2).

**Fix / verdict:** exposure is sufficient for an agent reading observations; add the read tool for parity with other domains.
