# Stage 6 — Plans and forecasts

**Status: source-supported with Low defects (F-06 doc drift/ID collision).**

Run identity: 365-day season; `seed` / `rulesetId` / opening scenario not exercised. All claims `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Source |
|---|---|---|---|
| Exposed | Pass | `record_marketing_plan` (order 83), `get_marketing_plan` (83.5), `submit_forecast` (84), `get_forecast_calibration` (84.5), all `observe` domain, phase `*`; `manage_markets action=enable` (`M/A/E`). All single registrations. | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`; `market-rhythm.ts#marketRhythmToolEntries` |
| Reachable | Pass | No gating prerequisite; `submit_forecast` price subject validated against `state.market.pricesCents`; plan crops parsed against planted crop catalog. | `submit_forecast`/`record_marketing_plan` handlers |
| Executed | Pass | `createMarketingPlanRecord` validates 1–15 unique crops, ≤1000 notes, monotonic revision; `createForecastSubmission` rejects past targets and out-of-range values; `evaluateMarketingPlan` scores acreage/share/strategy; `forecastCalibrationReport` scores against recorded market closes via `cachedPriceResolver(closeHistory)`. | `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord`, `#evaluateMarketingPlan`, `#createForecastSubmission`, `#forecastCalibrationReport` |
| Effective | Pass | Plans/forecasts write only intent/observation state; no market price or farm physics is mutated by a forecast. `manage_markets enable` stamps `extendedSystems.marketRhythm`. | `enableMarketRhythm`; `submit_forecast` handler |
| Observable | Pass | Plan read returns plan + evaluation; calibration returns MAE/RMSE/bias/Brier/interval coverage; calendar exposes enabled/applied/next report. | `get_marketing_plan`; `get_forecast_calibration`; `marketRhythmStatus` |
| Settled/durable | Pass (with F-06) | Report day Night pass runs once per report/year (`appliedReports`), mutates prices/base and records the pre-report close; `FORECAST_SUBMISSION_LIMIT` bounds state; invariant validates forecast ids. | `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`; caller `src/farmbench/engine/finance-system.ts`; `state/invariants-sensing-marketing-water.ts#assertForecasts` |

## Trace

- **Plan** (`record_marketing_plan`): validates strategy (`spot`/`forward`/`hta`/`basis`/`mixed`), parses crops, builds plan with revision from previous, stores in info and `state.marketingPlan`; returns plan + coherence evaluation. `get_marketing_plan` re-evaluates against current planted acres.
- **Forecast** (`submit_forecast`): validates variable (`tMaxC`,`tMinC`,`precipMm`,`rainProbability`,`price`), target date (not in the past), ranges; price forecasts need a positive market quote subject; stores in info + `state.forecasts` (last 400 by `FORECAST_SUBMISSION_LIMIT`); returns provisional calibration. `get_forecast_calibration` aggregates verified errors from recorded close history only.
- **Report-day rhythm**: `manage_markets action=enable` → `enableMarketRhythm` persists the seam. `advanceMarketRhythmNight` applies due `MARKET_REPORTS` once per report/year, updates `pricesCents` and `basePricesCents`, preserves the day's pre-report close in history so forecast scoring reads the real close, appends a `MARKET_REPORT` notice, and records `appliedReportBps`.
- **Report scheduling vs market close**: the market Night system runs before the report in the canonical order; `advanceMarketRhythmNight` explicitly avoids rewriting an already-recorded close.
- **Defect surface**: doc says the read tool keeps 500 submissions but `FORECAST_SUBMISSION_LIMIT = 400`; the submission id is `FC-<year>-<day>-<length+1>`, so once the 400-entry array is full on one day, `length+1` repeats and `assertForecasts` rejects with `INVARIANT_VIOLATION` (F-06).

## Conclusion

Plan recording, forecast submission and report-day Night effects behave as described and cannot alter farm physics or silently price sales. The only defect is the bound/id drift (F-06); forecasting itself is intact.

