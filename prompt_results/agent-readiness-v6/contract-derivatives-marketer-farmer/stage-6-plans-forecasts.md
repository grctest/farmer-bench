# Stage 6 — Plans and forecasts

`record_marketing_plan` / `get_marketing_plan` / `submit_forecast` /
`get_forecast_calibration` (`*`), `manage_markets action=enable` (`M/A/E`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `marketRhythmToolEntries` `src/farmbench/tools/registry/market-rhythm.ts` |
| Reachable | Pass | source-verified | phase `*` / `M/A/E` |
| Executed | Pass | source-verified | `createMarketingPlanRecord`, `evaluateMarketingPlan`, `createForecastSubmission` `src/farmbench/engine/marketing-plan.ts` |
| Effective | Pass | source-verified | forecasts scored against replayed market close; do not alter prices (separate state) |
| Observable | Pass | source-verified | `get_forecast_calibration` |
| Settled/durable | Pass | source-verified | dated submissions; report-day Night effects once |
| Repeatable | Pass | source-verified | per-day records |

## Trace

- Engine: `advanceMarketRhythmNight` `src/farmbench/engine/market-rhythm.ts`
  applies report-day effects once via a day stamp.
- Persisted state: marketing plan, forecast submissions.
- Ledger/NAV: none (advisory/calibration).
- Source symbols: `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`.

Stage verdict: **fully functional** (source-verified).
