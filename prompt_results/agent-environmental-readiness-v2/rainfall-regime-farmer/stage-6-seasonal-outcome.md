# Stage 6 — Seasonal outcome

**Verdict: FUNCTIONAL — realized water, not the forecast, drives settlement.**

- Harvest valuation derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts:945-953`, `:1742-1776`, `:2160-2171`). `cumulativeQuality` is the geometric daily-quality product whose water channel is `etWaterQualityFactor` fed by realized field weather (`agronomy.ts:1432-1435`), so a rain regime that actually fell changes the settled crop.
- `yieldPotential` (`src/farmbench/engine/yield.ts:17-25`) multiplies catalog max by soil-class, planting-fitness, seed and population factors; it is not forecast-driven.
- Rain also settles as erosion loss (`agronomy.ts:1006-1031`) and nutrient runoff (`src/farmbench/engine/agronomy-field-weather.ts:301-317`), both using realized `localWeather.precipMm` — so the water regime reaches fertility and quality, not just a yield multiplier.
- **Caveat:** forecast truth is the same seeded `dailyWeather` (`weather.ts#forecastWeather:530-540`), so a good forecast correlates with outcome by construction rather than by an independent skill model. Interval coverage can be scored retroactively (`weather.ts#forecastIntervalCoverage:1447`), but no tool posts a season-level forecast-vs-realized score.

Design intent: `lat.md/crops.md#Yield and harvest`; `lat.md/weather.md#Forecasts`.
