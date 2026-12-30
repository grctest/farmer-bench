# 03 — Forecast skill

**Stage goal (prompt §3.3):** a submitted forecast is scored against realised
weather or price with a published horizon.

**Audit header:** seed `farmer-bench-110-audit` (declared, not executed) ·
ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks.
No dispatcher probe was run.

**Stage verdict: PASS for forecast scoring; PARTIAL for the tenant's economic
loop** — forecasts are scored but free and not consumed by any handler (F110-01,
F110-05).

## Evidence matrix

| Gate | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `submit_forecast` (order 84) and `get_forecast_calibration` (order 84.5) are registered, phase `*`, agent-admitted and stateless-available. | source-verified | `src/farmbench/tools/registry/info-economy.ts:1270-1272,1443-1445`; `src/farmbench/tools/registry.ts:145,1092-1127` |
| Exposed | Schema inputs: `variable`, `value`/`forecastValue`, `targetYearIndex`, `targetDay`/`day`, `horizonDays`/`horizon_days`, `subjectId`, `p10`, `p90`, plus shared common fields. | source-verified | `src/farmbench/tools/input-schema-fallbacks.json#tools.submit_forecast`; `src/farmbench/tools/registry/info-economy.ts:1279-1333` |
| Executed | Validation rejects unknown variables, past target dates, non-finite values, inverted intervals, price forecasts without a live crop subject, and invalid ranges; the submission is stored in `info.forecastSubmissions` (bounded `FORECAST_SUBMISSION_LIMIT`) and mirrored to `state.forecasts`. | source-verified | `src/farmbench/engine/marketing-plan.ts:330-431`; `src/farmbench/tools/registry/info-economy.ts:1279-1310,1365-1393` |
| Horizon published | `horizonDays` is folded into `targetDay = clock.day + horizonDays`; `submittedAt` and `targetDay` are both returned in `submission`, so the effective horizon is derivable and the target date is validated not past. No explicit `horizonDays` echo | source-verified | `src/farmbench/tools/registry/info-economy.ts:1317-1333`; `src/farmbench/engine/marketing-plan.ts:353-357` |
| Scored against realisation | `forecastCalibrationReport` skips targets not yet reached (`targetAbsolute > currentAbsolute`), resolves weather via `weatherForRunDay` and price via `cachedPriceResolver(state.market?.closeHistory)`, and reports MAE/RMSE/bias/Brier/interval coverage. | source-verified | `src/farmbench/engine/marketing-plan.ts:466-556` |
| Read surface | `get_forecast_calibration` re-derives the same report (all variables, optional `includeErrors`) and does not mutate state. | source-verified | `src/farmbench/tools/registry/info-economy.ts:1445-1465` |
| No hidden truth leak | For unreached targets, no actual is emitted; only reached targets get `actual`. | source-verified | `src/farmbench/engine/marketing-plan.ts:487-508` |
| No decision consumption | `forecastSubmissions`/`forecasts` are read only by calibration and `info-value`; no planting, marketing-plan or sale handler conditions on a forecast or its calibration. The tool description says they "never change farm physics". | source-verified | `src/farmbench/tools/registry/info-economy.ts:1275-1278`; `rg 'forecastSubmissions' src/farmbench` → marketing-plan/info-economy/info-value only |
| No cost | `submit_forecast` never calls `payCash` or `addOwnerHours`; submitting is free. | source-verified | `src/farmbench/tools/registry/info-economy.ts:1272-1425` |

## Complete trace

| Field | Value |
| --- | --- |
| Public tool / action | `submit_forecast` (`action: 'submit_forecast'`); `get_forecast_calibration` |
| Exact schema | generated from `input-schema-fallbacks.json#tools.submit_forecast`; fields `variable`, `value`, `forecastValue`, `targetYearIndex`, `targetDay`, `day`, `horizonDays`, `horizon_days`, `subjectId`, `p10`, `p90` |
| Registration | `infoEconomyToolEntries` order 84 / 84.5, in `TOOL_REGISTRY` (`registry.ts:145`) |
| Availability predicate | `phase: '*'`; no state predicate in `availableToolsForState` |
| Handler | `src/farmbench/tools/registry/info-economy.ts:1272-1425` (`submit_forecast`), `:1445-1470` (`get_forecast_calibration`) |
| Engine mutation | `createForecastSubmission`; append to `info.forecastSubmissions` and `state.forecasts` (bounded slice) |
| Scheduler / Night caller | none — scoring is computed on read; `weatherForRunDay` / market `closeHistory` are the realisation authorities |
| Persisted state & invariants | `info.forecastSubmissions`; bounded via `FORECAST_SUBMISSION_LIMIT`; forecast record mirrored to `state.forecasts`; independent of farm physics |
| Observation / alert | calibration report (MAE, RMSE, bias, Brier, interval coverage); no observation alert consumes it |
| Ledger / NAV settlement | none (free; no cash, no owner hours, no NAV entry) |
| Exact source symbol | `infoEconomyToolEntries#submit_forecast`, `createForecastSubmission`, `forecastCalibrationReport`, `cachedPriceResolver` |
| Evidence class | source-verified |

## Gate findings

- **Exposed:** PASS.
- **Reachable:** PASS (free, phase `*`).
- **Executed:** PASS. `createForecastSubmission` validates and persists; price
  forecasts require a positive live quote.
- **Effective:** PASS for measurement. The calibration is a real scoring loop
  against realised weather and recorded closes.
- **Not consumed:** The forecast value and calibration never feed a decision
  handler. That is recorded under F110-01 (High, portfolio payoff) and F110-05
  (Low, free/unconsumed forecast loop) in
  [findings-and-fixes.md](findings-and-fixes.md).

