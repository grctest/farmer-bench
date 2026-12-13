# Rainfall-regime farmer - agentic readiness audit

Narrow environmental lens: calibrated precipitation structure - the Ames
anchor, seasonal wet/dry Markov spells, and Gamma rain bands - shaping one
season's water on the public tool surface. Source-only audit: no app,
dispatcher probe, model provider or test suite was run. Runtime claims are
marked `not re-probed`.

## Verdict

**Partially ready.** The Markov chain and Gamma amounts are live in
`dailyWeather`, the regime multiplies wet-day frequency and amount, and the
observation publishes today's band plus a pro-rated anchor gap
(`source-verified`). The calibration itself is inconsistent with its own
anchor: monthly normals total 805 mm against a 959 mm anchor, the Markov chain
implies roughly 141 wet days against an anchor of 101.8, and the forecast tool
drops the wet/dry band and streak it already has in truth.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | ready |
| 2 Regime and forecast read | [02-regime-forecast.md](02-regime-forecast.md) | partial |
| 3 Realized rain versus anchor | [03-realized-vs-anchor.md](03-realized-vs-anchor.md) | biased |
| 4 Spell sequencing | [04-spell-sequencing.md](04-spell-sequencing.md) | partial |
| 5 Fieldwork and stress effects | [05-fieldwork-stress.md](05-fieldwork-stress.md) | ready with caveats |
| 6 Seasonal outcome | [06-seasonal-outcome.md](06-seasonal-outcome.md) | partial |
| 7 Profit | [07-profit.md](07-profit.md) | inconclusive |

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

- `source-verified` - read directly in the cited `src/` symbol chain.
- `committed-artifact` - from a committed document or reference result.
- `historical` - design-doc intent, not re-checked at runtime.
- `not re-probed` - runtime behavior this source-only audit cannot claim.

## Key sources

- `lat.md/weather.md` (Daily weather; Forecasts; Climate regimes)
- `lat.md/design-decisions.md` (Determinism first; Comparability contracts)
- `src/farmbench/engine/calibrated-weather.ts` (`AMES_ANCHOR`,
  `LIVE_NORMAL_ANNUAL_PRECIP_MM`, `amesPrecipitationAnchorGapMm`,
  `WET_DRY_MARKOV`, `WET_REGIME_PROBABILITY_MULTIPLIER`, `wetProbability`,
  `wetDayStationaryProbability`, `PRECIPITATION_GAMMA`,
  `precipitationBandForMonth`, `coherentRegimeSequence`,
  `meteorologicalSeasonForMonth`)
- `src/farmbench/engine/weather.ts` (`MONTHLY_NORMALS`, `dailyWeather`,
  `wetStateForDay`, `forecastWeather`, `forecastWeatherWithConfidence`,
  `weatherForRunDay`, `weatherForStateRead`, `validateDailyWeather`,
  `weatherYearFor`)
- `src/farmbench/engine/observe-views.ts` (`projectWeatherView`,
  `seasonToDatePrecipMm`)
- `src/farmbench/tools/registry/observe.ts` (`get_weather_forecast`)
- `src/farmbench/tools/registry/advanced-systems.ts` (`get_climate`)
