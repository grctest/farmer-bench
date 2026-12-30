# Stage 4 — Spell sequencing

## Scope

Coherent wet and dry runs without day-to-day whiplash; does the Markov
structure hold in play?

## What works (`source-verified`, `runtime-probed`)

- `weather.ts#dailyWetStatesForSeed` resolves a deterministic 365-day two-state
  Markov chain per `(seed, regime)` on the isolated `weather` stream, memoized
  in `WET_STATE_CACHE`.
- `weather.ts#wetStateForDay` returns
  `{ wet, previousDayWet, wetStreakDays, dryStreakDays, season, pWetTomorrow }`.
- `calibrated-weather.ts#wetProbability` applies
  `WET_DRY_MARKOV[season] * WET_REGIME_PROBABILITY_MULTIPLIER[regime]`, clamped
  to `[0, 1]`; the regime multiplier is live.
- `DailyWeather` carries `isWetDay`, `previousDayWet`, `wetStreakDays`,
  `dryStreakDays`, `meteorologicalSeason` and `pWetTomorrow`; observation
  exposes `isWetDay`, `pWetTomorrow`, `meteorologicalSeason` and a
  `forecastBand` with the current wet/dry streaks.
- SEED-1 probe: P(wet|wet)=0.265, P(wet|dry)=0.434, max dry run 12 days,
  max wet run 7 days.

## What is broken or missing

- **Medium — transition probabilities are anti-persistent as coded.**
  `WET_DRY_MARKOV` gives `wetAfterWet` below `wetAfterDry` in every season
  (MAM 0.26/0.48, JJA 0.21/0.42, SON 0.18/0.39, DJF 0.15/0.35). That means a
  wet day is *less* likely to be followed by another wet day than a dry day
  is, so "spells" are isolated wet days rather than clustered storms (seed-1
  probe: 113 three-day wet/dry alternations in 363 steps). The in-code comment
  already flags the conditioning convention for source confirmation. (F-05)
- **Medium — stationary wet-day rate misses the anchor.** The chain implies
  123.7 wet days/yr (MAM 0.393, JJA 0.347, SON 0.322, DJF 0.292) versus 101.8
  in `AMES_ANCHOR`. (F-04)
- **Medium — `coherentRegimeSequence` only suppresses year-to-year whiplash**,
  not day-to-day runs; there is no direct "spell" surface in a tool (only
  today's `forecastBand` on `get_observation`).
- **Low — forecast rows do not carry `pWetTomorrow`/streak state**, so an agent
  planning across the next 3–7 days cannot sequence around the Markov chain.
  (F-07)

## Fixes

- Confirm the Ames daily-series convention for `WET_DRY_MARKOV`; if inverted,
  swap the pairs and add a stationary-rate test pinned to
  `AMES_ANCHOR.wetDaysPerYear / 365`.
- Add a season-scale spell summary to `get_climate` or a new
  `get_climate_outlook`: current wet/dry run, run-length distribution-to-date
  and `pWetTomorrow` for the next 7 days.
- Carry `isWetDay`/`pWetTomorrow`/streaks into `PublishedForecastBandDay` and
  `get_weather_forecast` rows.
