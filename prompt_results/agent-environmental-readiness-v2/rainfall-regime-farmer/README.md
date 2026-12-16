# Rainfall-regime farmer - environmental readiness audit

Lens: calibrated precipitation structure (Ames anchor, wet/dry Markov spells,
Gamma rain bands) shaping a whole season. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified** (read in `src/`), **committed-artifact**
(`lat.md/`, `docs/`), **runtime-probed** (executed), **historical** (prose only).
No full-season run or provider was executed for this audit.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-regime-and-forecast.md](02-regime-and-forecast.md) |
| 3 | [03-realized-rain-vs-anchor.md](03-realized-rain-vs-anchor.md) |
| 4 | [04-spell-sequencing.md](04-spell-sequencing.md) |
| 5 | [05-fieldwork-and-stress.md](05-fieldwork-and-stress.md) |
| 6 | [06-seasonal-outcome.md](06-seasonal-outcome.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The calibrated generator is live (Markov + regime multiplier + Gamma bands +
monthly-normal scaling), and the observation publishes anchor gaps. The weak
points are the *read* side: the forecast ignores the active regime, the
generator's own normal total (805 mm) is 154 mm below the anchor it is compared
against (959 mm), forecast rows drop spell structure, and the 7-day window
cannot cross the year boundary. Two High, three Medium, two Low.

## Key sources

`src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`, `#WET_DRY_MARKOV`,
`#PRECIPITATION_GAMMA`, `#coherentRegimeSequence`,
`#amesPrecipitationAnchorGapForSeason`; `src/farmbench/engine/weather.ts#dailyWeather`,
`#wetStateForDay`, `#forecastWeather`, `#forecastWeatherWithConfidence`;
`src/farmbench/tools/registry/observe.ts#get_weather_forecast`;
`src/farmbench/engine/observe-views.ts` (anchor-gap publication).
