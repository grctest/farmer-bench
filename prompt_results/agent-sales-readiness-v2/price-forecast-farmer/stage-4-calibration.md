# Stage 4 — Calibration — price-forecast farmer

**Status: PARTIAL — price accuracy is scored; price interval coverage is not.**

## What works
- `forecastCalibrationReport` (`engine/marketing-plan.ts:398-469`) verifies price submissions against `realizedMarketPriceCents`, producing MAE, RMSE and bias; Brier is reserved for rain probability. (**source-verified**)
- Probe: a 520c corn forecast for day 60 with seed 1 verifies against replayed close 470c → `verified:1, MAE 50, RMSE 50, bias 50`. (**runtime-probed**)
- `get_forecast_calibration` (`:1180-1222`) exposes the report through the dispatcher. (**source-verified**)

## Broken / missing
- Interval bounds are accepted for price forecasts but coverage is computed only from weather submissions: `weatherSubmissions = submissions.filter(v !== 'price')` and `intervalCoverageScope:'weather'` (`info-economy.ts:1151-1174,1200-1209`). A price band's 80% coverage is never scored. (**source-verified**)
- `forecastIntervalCoverage` itself reads `dailyWeather` for all variables (`engine/weather.ts`), so it cannot score a price band. (**source-verified**)

## Fix
- Add a price-aware interval resolver that replays the target-day close and compute coverage for `price` submissions; report separate `weatherCoverage` and `priceCoverage` with explicit scope labels.

## Evidence
- `engine/marketing-plan.ts#forecastCalibrationReport`, `#realizedMarketPriceCents`; `tools/registry/info-economy.ts#get_forecast_calibration` weather filter; `engine/weather.ts#forecastIntervalCoverage`.
- Design anchor: `lat.md/validity.md` (probe-backed accuracy).
