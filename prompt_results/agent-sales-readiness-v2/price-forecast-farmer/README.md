# Price-forecast farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Measurement-ready, decision-advisory.** Price forecasts with intervals are accepted, persisted and scored against replayed evening closes, so the named weather-only seam is fixed. No sale path consumes a forecast, however, and the published lens never submits one.

**Lens:** Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables. **Persona:** seed-1 agent submitting price forecasts and selling when the forecast favours a date.

## Method and evidence labels
- Design grounding: `lat.md/marketing-channels.md#Marketing channels#Marketing plans`, `lat.md/information-programs.md`, `lat.md/precision-agronomy.md`, `lat.md/validity.md`, plus `README.md`.
- Evidence: **source-verified**, **runtime-probed** (Node 26 TS-transpile loader, seed 1), **committed-artifact**. No bun, no full dispatcher probe, no model provider, no modifications outside the assigned folder.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS for tools; own forecasts hidden unless market rhythm is on. |
| 2. Forecast variables | [stage-2-forecast-variables.md](stage-2-forecast-variables.md) | FIXED: `ForecastVariable` includes `price`. |
| 3. Submission | [stage-3-submission.md](stage-3-submission.md) | WORKS: `submit_forecast` persists price + p10/p90; engine constructor split remains. |
| 4. Calibration | [stage-4-calibration.md](stage-4-calibration.md) | PARTIAL: price MAE/RMSE/bias live; interval coverage weather-only. |
| 5. Price path link | [stage-5-price-path-link.md](stage-5-price-path-link.md) | WORKS via replayed `stepMarketPrices` closes; replay uses fallback bases. |
| 6. Forecast-driven sale | [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md) | GAP: no sale path reads a forecast submission. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS; Low raw-JSON parity nit. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Lens is a spot-price proxy; no forecast submitted. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 6 open + 1 low + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `ForecastVariable = 'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'` (`engine/info-state.ts:128-133`) and `ForecastSubmission` carries `p10`/`p90` (`:136-148`). (**source-verified**)
- `forecastCalibrationReport` scores price forecasts via a resolver that replays `stepMarketPrices` evening closes (`engine/marketing-plan.ts:51-75,398-469`). (**source-verified**)
- `submit_forecast` (`tools/registry/info-economy.ts:1020-1178`) validates crop subject and interval bounds, stores the submission and reports calibration with `intervalCoverageScope:'weather'`. (**source-verified**)
- Committed artifact seeds 1/2/3 all `profitable:false`; eight sales lenses are `marketLens` spot-price rows. (**committed-artifact**)

## Now-fixed since the prior sweep
- **Named suspect seam resolved:** forecast variables and skill scoring are no longer weather-only. `price` is a first-class variable and calibration verifies it against replayed market closes. Probe: forecast 520 vs replayed close 470 → `MAE 50, verified 1`. (**source-verified** + **runtime-probed**)
- `submit_forecast` and `get_forecast_calibration` are registered dispatcher tools, so the measurement loop is reachable. (**source-verified**)
