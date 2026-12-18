# Stage 3 — Forecast skill

**Header:** seed `farmer-bench-110-audit` (declared, not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not
re-probed.

**Stage verdict: Functional as a scored readout; it does not itself move a decision
(F110-01 context).** A submitted forecast is scored against the deterministic weather
record or the recorded nightly market close at a published target/horizon, with interval
coverage across both weather and price variables. The result is a read-only calibration
report; the only price `actual` is exposed once the bounded close exists.

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `submit_forecast` | `infoEconomyToolEntries` order 84, domain `observe`, phase `*`; description names variables `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price` | `submit_forecast.invoke` (`info-economy.ts` ~1197–1358) | Writes `infoNetwork.forecastSubmissions[]` and `state.forecasts[]` through `toForecastRecordState`; no scheduler/Night caller for the submission | `createForecastSubmission` (`marketing-plan.ts#createForecastSubmission`) validates target/horizon; retained list sliced to `FORECAST_SUBMISSION_LIMIT` | Returns `submission`, `pending`, `calibration` with `intervalCoverage`, `legacyIntervalCoverage`, `intervalCoverageScope: 'all'` | No cash/NAV posting; forecast is explicitly provisional and "never changes farm physics" | source-verified | Functional |
| Exposed | `get_forecast_calibration` | `infoEconomyToolEntries` order 84.5, phase `*`, read-only | `get_forecast_calibration.invoke` (~1370–1406) | None | Reads the same retained submissions | `forecastCalibrationReport` returns MAE, RMSE, bias, Brier for rain probabilities and interval coverage; `errors` bounded to 10 unless `includeErrors` | None | source-verified | Functional |
| Reachable | `submit_forecast` | Price variable requires `subjectId` naming a crop with a positive market quote; `isPriceForecastSubject` / `priceForecastSubjects` gate before any write | `parseForecastVariable`, `isPriceForecastSubject` | — | Unknown crop is refused with `UNKNOWN_CROP` and `available` list | — | — | source-verified | Reachable |
| Executed | `submit_forecast` | `targetYearIndex`, `targetDay`, `horizonDays`, `value`, optional `p10/p90` | `createForecastSubmission` in try/catch → `VALIDATION_ERROR` on bad input | Appends one submission; bounded by `FORECAST_SUBMISSION_LIMIT` | `toForecastRecordState` carries `horizonDays` and price unit from `marketPriceUnit` | `calibration` computed immediately with `cachedPriceResolver(state.market?.closeHistory)` | No ledger entry | source-verified | Functional |
| Effective | scoring against reality | `forecastCalibrationReport` (`marketing-plan.ts#forecastCalibrationReport`); price actual via `realizedMarketPriceCents` (`marketing-plan.ts#realizedMarketPriceCents`); weather via `forecastIntervalCoverage` (`weather.ts`) | Compares target-day forecast to the recorded deterministic weather or the recorded bounded market close | Night closes the market (`events-markets.md#Markets and prices`); scoring reads the persisted close, never a caller price | `actual` is published only when the target-day close exists (`info-value.ts#get_value_of_information`); `truthObservedAt` is a date, not hidden truth | `intervalCoverage` uses both weather and price; legacy weather-only figure retained as `legacyIntervalCoverage` | None | source-verified | Functional |
| Observable / recoverable | `get_forecast_calibration`, `get_value_of_information` | Orders 84.5 / 85.5, phase `*` | `forecastCalibrationReport`, `forecastIntervalCoverageAllVariables`, `realizedMarketPriceCents` | — | — | Published MAE/RMSE/bias/coverage and per-price `actual`; enabling tool `submit_forecast` in the VOI `pricing` block | None | source-verified | Functional |
| Settled / durable | forecast records | — | Persisted in `infoNetwork.forecastSubmissions` and `state.forecasts` | Survives ticks/year boundaries as bounded state | `FORECAST_SUBMISSION_LIMIT` bounds retention; `toForecastRecordState` keeps unit/horizon | — | No NAV impact | source-verified | Functional |
| Repeatable / economical | `submit_forecast` | — | Repeated submissions append distinct ids `FC-<year>-<day>-<n>` | — | — | Calibration improves as more forecasts resolve | Each submission is free; no cash gate and no payoff — F110-01 context | source-verified | Functional (payoff absent) |

## Trace

1. **Exposure.** Both tools are registered in `infoEconomyToolEntries` (84 / 84.5),
   provider-visible through `TOOL_REGISTRY` → `providerVisibleTools` →
   `exportToolSchemas`, and callable in every phase.
2. **Reachability.** No cash gate or domain prerequisite. The only precondition is a
   grounded subject for price forecasts (`isPriceForecastSubject` checks the live market
   quote).
3. **Execution.** `submit_forecast` parses aliases for variables and target/horizon,
   requires finite `value` and paired finite `p10`/`p90`, and writes one bounded
   submission.
4. **Effectiveness.** `forecastCalibrationReport` and
   `forecastIntervalCoverageAllVariables` score against the deterministic weather record
   and the recorded nightly market close (`cachedPriceResolver`), so a caller cannot
   supply the realised value. `realizedMarketPriceCents` publishes `actual` only after
   the bounded close exists.
5. **Observation and recovery.** Calibration reports and the VOI `forecastCalibration`
   block disclose realised-versus-forecast error and coverage; `get_value_of_information`
   names `submit_forecast` as the enabling tool in its `pricing.forecast` row.
6. **Settlement and durability.** Forecasts are advisory records: no ledger entry and no
   NAV bucket. They persist as bounded state and are read by the calibration/VOI tools.
7. **Repeatability and economics.** Forecasts can be submitted repeatedly and scored
   repeatedly, but no handler converts a skillful forecast into a priced sale-timing or
   input decision; this is one facet of F110-01, not a separate defect.

## Stage findings

- No stage-specific defect. F110-01 (High) covers the missing decision bridge.
