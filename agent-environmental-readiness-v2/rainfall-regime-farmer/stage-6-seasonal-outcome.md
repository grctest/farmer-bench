# Stage 6 — Seasonal outcome

**Design intent.** `lat.md/crops.md#Yield and harvest` says yield is reduced by water stress; the prompt asks whether yield/marketing settlement reflects the realized water regime rather than just the forecast.

**Exposed / reachable / functional**

- Realized rain is the only input to the soil water path: `agronomy-field-weather.ts:203-211` uses `localWeather.precipMm`; `agronomy.ts:1138-1154` computes `etWaterQualityFactor` with stage-weighted `waterStressStageFor`; `yield.ts#WATER_STRESS_KY` / `#etDeficitYieldFactor` price the deficit (`lat.md/crops.md:23`). Telemetry `waterStressKyStage`, `etDeficitFactor` is written to the stand (`agronomy.ts:1180-1183`) and exposed by `get_field_status`.
- Harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`lat.md/crops.md:23`), so rain-driven daily quality changes genuinely alter graded lots and cash.
- Forecasts are **not** used as a settlement shortcut: `forecastWeatherWithConfidence` only appears in the read tool (`registry/observe.ts:464`), never in the tick path.

**Broken / missing for an AI agent**

- The climate regime's `precipitationMultiplier` is applied to daily weather (`applyClimateRegimeState`, `weather.ts:1438`), but the wet/dry chain is seeded only by `(seed, day)` (`weather.ts:228-251`), not by the regime; a "wet" regime scales amounts without lengthening wet spells, so spell structure and regime label can disagree.
- There is no season-level read connecting realized precipitation to the yield debit (no water-outcome line in `buildObservation` or `get_nav_breakdown` beyond the per-field ET factor).

**Fix.** Seed the wet/dry chain with the active regime (or a regime-conditioned transition table) and publish a season water outcome block (realized mm, anchor gap, ET deficit factor, yield factor) in observation and a dedicated read tool.
