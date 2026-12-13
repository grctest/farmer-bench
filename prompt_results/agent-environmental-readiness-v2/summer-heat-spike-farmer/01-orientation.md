# Stage 1 - Orientation

Does the climate readout disclose the probability and band of a spike before the hot day?

**Verdict: YES, with a drift risk.** The band is published in two observation paths, but the
numbers are duplicated literals rather than the engine constants.

## What is published

- `projectEnvironmentalDerived` (`src/farmbench/engine/observe-views.ts`, lines 830-838)
  and `projectWeatherView` (lines 1854-1861) both emit `spikeProbabilityBand`:
  `probabilityPct: 5`, `minUpliftC: 5`, `maxUpliftC: 9`, `activeMonths: [6, 7, 8]`,
  a basis string and `enablingTool: 'get_weather_forecast'`.
- The heat-dome block beside it publishes `armed`, `hotDayStreak`, `triggerTempC` and
  `requiredHotDays`.

## Drift risk

The published values come from `HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = 5`,
`HEAT_SPIKE_PUBLISHED_MIN_UPLIFT_C = 5` and `HEAT_SPIKE_PUBLISHED_MAX_UPLIFT_C = 9`
(`observe-views.ts`, lines 551-553), which duplicate `HEAT_SPIKE_PROBABILITY = 0.05`,
`HEAT_SPIKE_MIN_UPLIFT_C = 5` and `HEAT_SPIKE_MAX_UPLIFT_C = 9`
(`src/farmbench/engine/weather.ts`, lines 219-223). If the engine values change, the
published band silently stays stale (SHS-01). The basis string also says the draw is in
`weather.ts#dailyWeather`, but the draw lives in `heatSpikeUpliftC` and is applied by
`applyClimateRegime`/`applyClimateRegimeState` (see stage 2).

## What is not published

- The minimum-temperature uplift (0.4x the maximum uplift) is not in the band, so an agent
  reading "5-9 C" cannot infer the night warming (SHS-07).
- Today's actual uplift is not disclosed directly; the agent infers it from the forecast
  and realised temperature, both of which include it.

## References

- Design intent: `lat.md/weather.md#Climate regimes` (seeded extremes and probability).
- Source: `src/farmbench/engine/observe-views.ts#HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT`,
  `src/farmbench/engine/weather.ts#HEAT_SPIKE_PROBABILITY`.
