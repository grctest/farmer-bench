# Stage 4 — Weather application

**Verdict: Live path applies the regime; two authority drifts remain.**

## Design intent

`lat.md/weather.md#Climate regimes` expects the regime to shift daily temperature, rainfall and season length through the whole season.

## What works

- [source-verified] `applyClimateRegimeState` / `weatherForRunDay` (`weather.ts:1547+`) apply precipitation multiplier, temperature delta and season shift to daily weather; `quarterlyCropGdd` (`agronomy.ts:686-701`) passes `climate.regime.growingSeasonShiftDays` into `gddForDay` at `:862-866`.
- [source-verified] `lat.md/weather.md:41` confirms the stored shift reaches thermal time as a bounded ±1% GDD per shifted day.

## What is broken or missing for the agent

- [source-verified] `CLIMATE_REGIME_SHAPE.cool` (`weather.ts:957-961`) is `{precip 1.1, delta -2, shift -4}` while `catalog/data/climate/regimes.json` `climate-cool` is `{0.95, -2, -5}`; live runs load the catalog, but catalog-less tests and fallback paths disagree (M5).
- [source-verified] `advanceStandDay` (`phenology.ts:533-551`) and `advanceStandDayWithClimate` (`:1018+`) accept no season shift — but both have **zero callers**, so this is now an API-drift/dead-helper issue rather than a live settlement skip (M6 narrowed/resolved).

## How to fix

- Load the catalog once in `createClimateSystem` and pass it to every `climateRegimeStateForYear` call; add a drift assertion test vs `regimes.json`. If `advanceStandDay` is retained, add a `growingSeasonShiftDays` parameter for API consistency.

## Renewal (current source)

Stage is functionally complete: `applyClimateRegimeState`/`weatherForRunDay` shift daily weather, `quarterlyCropGdd` (`agronomy.ts:862-866`) carries the season shift, and `assertClimateRegimeShapeMatchesCatalog` is callable (former M6/M5 resolved). Residual fallback shape drift is F5.
