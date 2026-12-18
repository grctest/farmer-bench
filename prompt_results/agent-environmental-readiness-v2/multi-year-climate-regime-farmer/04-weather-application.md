# Stage 4 - Weather application

## What works (source-verified)

- The live path is `src/farmbench/engine/weather.ts#resolveWeatherForDay`
  (approx. 2052-2122) -> `#applyClimateRegimeState` (approx. 1954-1994). It
  applies the persisted `temperatureDeltaC` scaled by `severity` (half to
  tMin, full to tMax), the catalog `precipitationMultiplier` scaled by
  severity, the `REGIME_SOLAR_WIND` solar/wind companions (approx. 2170-2182),
  and the shared seeded summer heat spike. Heat-dome uplift settles once after
  the regime (approx. 2098-2121).
- Wet-day frequency is shifted separately by
  `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`
  (approx. 153-159) inside `#wetProbability`, consumed by `dailyWeather`
  (approx. 440).
- `growingSeasonShiftDays` reaches thermal time: `agronomy.ts` passes
  `climate?.regime?.growingSeasonShiftDays` into `#quarterlyCropGdd` (approx.
  1379-1392), and `phenology.ts#gddForDay` applies it as
  `thermal * max(0, 1 + shift/100)` (approx. 508-531). This is the
  post-remediation season-shift path and it is live.

## Gaps for an agent

- **ET is not shifted on the live path.** `applyClimateRegimeState` returns the
  base `et0Mm` unchanged (approx. 1978-1993), so a heat/drought regime raises
  temperature without raising evaporative demand. The fallback
  `#applyClimateRegime` does multiply et0 (1.25 drought, 1.3 heat, 0.9 wet,
  0.85 cool; approx. 1399-1433), and only the separate drought *event* earns
  the 1.5x ET in agronomy (`droughtActiveForState`, `agronomy.ts:1275-1280`,
  `events.ts:471`).
- **Two appliers, two tables.** `applyClimateRegime` hardcodes drought precip
  0.35 / tMax +2, wet 1.45 / -1, heat 0.8 / +4, cool 1.1 / -3, while the
  persisted path uses the catalog's 0.7 / +1.5, 1.35 / -0.5, 0.9 / +2.5,
  0.95 / -2. The fallback is reachable whenever `state.climate?.regime` is
  absent (approx. 2061-2085) and ignores the variable-regime flag.
- **Precipitation has two multipliers.** The Markov frequency multiplier
  (1.35 wet / 0.65 dry) and the catalog amount multiplier (1.35 wet / 0.7
  drought) compound, so a wet season is roughly 1.8x normal total at severity 1,
  not 1.35x.
- **No clamp after the overlay.** `dailyWeather` caps a day at
  `MAX_DAILY_PRECIP_MM` = 150 (approx. 268, 452-457) and clamps the monthly
  scale to [0.2, 3], but `applyClimateRegimeState` multiplies precipitation
  afterwards with no cap and no re-validation.
- A persisted `variable` record applies no shift beyond its stored (neutral)
  multipliers; `applyClimateRegime` has no `variable` case.

## Verdict

**Functional: the persisted regime really shifts the season - with uncalibrated
and duplicated seams.**
