# Stage 3 — Realized rain versus anchor

**Question.** Does daily precipitation accumulate against the Ames anchor so a
gap is genuinely detectable — and is the gap meaningful?

**Evidence.** Source-verified; runtime not re-probed.

## Intended design

`lat.md/weather.md#Weather and climate#Daily weather` gives the anchor as Ames/ISU
1991–2020 normals: **959 mm** annual precipitation, **101.8** wet days, 0.25 mm
wet-day threshold, Gamma amounts rescaled to monthly normals with a factor
clamped to `[0.2, 3]`, and `validateDailyWeather` bounding every generated day.
`lat.md/design-decisions.md#Determinism first` makes every draw seed-addressed.
`lat.md/crops.md#Crops and soil#Soil` gives soil water truth to
`updateSoilWithFlux`.

## What works (source-verified)

- `weather.ts#dailyWeather` (419–490) draws the wet/dry state from
  `wetStateForDay(seed, day, regime)`, scales the Gamma mean to the monthly
  normal (`amountScale` clamped `[0.2, 3]`, lines 442–451), caps a day at
  `MAX_DAILY_PRECIP_MM = 150` (268, 452–457) and calls `validateDailyWeather`
  before returning. Solar is normalised through `CLOUD_FACTOR_MEAN = 0.86`.
- ` AmesPrecipitationAnchorGapForSeason` is now a live helper with real callers:
  `observe-views.ts#projectWeatherView` publishes `dailyAnchorGapMm`
  (`amesPrecipitationAnchorGapForSeason(today.precipMm, 1)`, lines 2302–2305) and
  `seasonAnchorGapMm` (lines 2306–2309), and the field block publishes its own
  `seasonAnchorGapMm` (3633–3639). This is the prompt's "M-1 resolved" note.
- `weather.ts#nextFieldRainAccumulator` (151–169) writes `rainMmLast24h`,
  `rainMmLast48h` and `seasonPrecipMm`, consumed by the field observation.
- `observe-views.ts#seasonToDatePrecipMm` (2234–2246) accumulates realized
  regime-aware precipitation day 1..`clock.day` through `weatherForStateRead`.

## What is broken or missing for the agent

1. **The generator normal is 154 mm below the anchor it is compared against.**
   `MONTHLY_NORMALS` precip (`weather.ts` 240–257) sums to 805
   (25+25+45+80+105+115+100+100+80+60+40+30), mirrored by
   `calibrated-weather.ts#LIVE_NORMAL_ANNUAL_PRECIP_MM` (35–37);
   `AMES_ANCHOR.annualPrecipitationMm = 959` (24) and
   `amesPrecipitationAnchorGapMm()` returns **+154** (40–42). Two registered
   bands disagree: `weather-annual-precipitation` 700–900 mm with basis “around
   805 mm” (`validity/calibration.ts` 397–408) and `ames-annual-precipitation`
   950–970 mm (1098–1108). A neutral season reads about −154×day/365, so a
   developing drought is indistinguishable from a structural bias. → Finding **H2**.
2. **The gap is pro-rated linearly despite strong seasonality.**
   `amesPrecipitationAnchorGapForSeason` computes
   `realized − 959 × day/365` (calibrated-weather.ts 65–67), while monthly
   normals run 25 mm in January to 115 mm in June. The mid-season gap mixes
   seasonality with regime. → Finding **M1**.
3. **Two different cut-offs for "season to date".** `seasonToDatePrecipMm`
   loops through and **includes today** (observe-views.ts 2236), while the field
   `seasonPrecipMm` accumulator holds completed nights only; the two
   `seasonAnchorGapMm` fields therefore disagree by one day. The loop also
   re-resolves the whole year on every observation build (no daily-weather
   memo; only the wet chain is memoised in `WET_STATE_CACHE`). → Finding **M6**.
4. **`seasonPrecipMm` is never reset across crop years.**
   `nextFieldRainAccumulator` only adds (weather.ts 151–169),
   `state/field-state.ts#FieldState` carries no year stamp (line 266), and no
   rollover code resets it. After year 0 the field gap compares multi-year rain
   with a single-year anchor. → Finding **M4**.
5. **The anchor baseline itself is unpublished.** No tool or runner references
   `AMES_ANCHOR` (grep of `src/farmbench/tools` and `src/farmbench/runner` finds
   none); `amesPrecipitationAnchorGapMm()` has no production caller.
   `dailyAnchorGapMm` is a one-day deviation, not a cumulative gap, and
   `amesSolarAnchorGapMm` returns an MJ/m²/day delta under an “Mm” name.
   → Finding **L3**.

## Fix

- Normalize `MONTHLY_NORMALS` to `AMES_ANCHOR.annualPrecipitationMm` before use
  (preserve monthly shape), or rename the readout to `liveNormalVsAnchorMm` and
  publish realized-vs-live-normal separately; reconcile both `CALIBRATION_BANDS`
  entries in the same change.
- Change `amesPrecipitationAnchorGapForSeason` to compare against cumulative
  monthly normals through `dayOfYear` rather than `959 × day/365`.
- Memoize per-`(seed, year, day)` resolved weather (or persist a season total)
  and use one cut-off for both `seasonAnchorGapMm` fields.
- Stamp `seasonYearIndex` on the field accumulator and reset when the clock year
  differs. Publish `AMES_ANCHOR` and the pro-rate basis beside the gaps; rename
  the solar helper and label `dailyAnchorGapMm` as a one-day deviation.
