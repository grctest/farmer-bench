# Stage 4 — Calibration

Does `forecastCalibrationReport` score price accuracy, or only weather-only outcomes?

## Intent (docs)

[[lat.md/validity]] demands explicit, verifiable evidence and calibration bands; [[lat.md/marketing-channels#Marketing plans]] says forecasts are kept "for later error analysis". The persona reads calibration to learn whether its price forecast was accurate before acting on it. Price accuracy means error against the engine's market close, not weather.

## Reality (code)

**Calibration is weather-only.** `forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts:282-369`) loops over submissions whose target date has passed (`:289-293`) and computes `actualValue` from `dailyWeather(seed, submission.targetDay)` (`:294`):

```
tMaxC -> weather.tMaxC; tMinC -> weather.tMinC; precipMm -> weather.precipMm;
otherwise (rainProbability) -> weather.precipMm > 0 ? 100 : 0
```
(`:295-304`). Error, squared error and Brier are then derived from that weather actual (`:305-322`); aggregates MAE/RMSE/bias/Brier are returned (`:324-368`). There is **no branch for a price variable and no reference to `marketPrice`, `stepMarketPrices`, `lastClose` or `MarketState`.**

**Confirmed by its callers.** `get_forecast_calibration` (`src/farmbench/tools/registry/info-economy.ts:1113-1140`) describes itself as scoring "against the deterministic weather record: MAE, RMSE, bias and Brier score for rain probabilities" (`:1117-1118`) and passes the session seed (`:1120-1129`). `get_info_value` (`tools/registry/info-value.ts:107-111`) and `submit_forecast` (`info-economy.ts:1100-1104`) call the same function. All three therefore report weather accuracy only.

**Seed bug latent.** `submit_forecast` hardcodes seed `'farmbench'` (`:1103`) whereas `get_forecast_calibration` uses `context.seed` (`:1120-1121`). With weather-only scoring this changes `dailyWeather` for the same submission; once a price branch is added it would silently score against the wrong price path.

**Intervals are never scored.** Even for weather, the report has no coverage/width metric for the documented `ForecastInterval`; the submission carries only a point `value`.

## Runtime evidence

No probe possible (Stage 1). Actual value source (`dailyWeather`) and the absence of any market import are static facts; no seed required.

## Works / broken / missing

- **Works:** correct MAE/RMSE/bias/Brier math for the four weather variables, with bounded retention of error records (`:1135` limits display).
- **Broken:** the only accuracy model is disconnected from the market close the persona needs to predict.
- **Missing:** price-vs-close error, interval coverage/calibration, and a consistent seed across callers.

## Fixes

See F-02, F-08 in [findings-and-fixes.md](findings-and-fixes.md).
