# Stage 6 — Plans and forecasts (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`record_marketing_plan`/`get_marketing_plan`/`submit_forecast`/`get_forecast_calibration` and `manage_markets action=enable` trace plan coherence, dated forecast submissions, replayed market-close scoring and one-time report-day Night effects; forecasts do not alter farm physics or become prices.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `record_marketing_plan` / `submit_forecast` (`*`) | `info-economy.ts:935` / `:1021` | source-verified |
| `get_marketing_plan` / `get_forecast_calibration` (`*`) | `info-economy.ts#infoEconomyToolEntries` | source-verified |
| `manage_markets` (M/A/E) | `market-rhythm.ts:24` | source-verified |
| Plan/forecast engine | `marketing-plan.ts#createMarketingPlanRecord:165` / `#evaluateMarketingPlan:224` / `#createForecastSubmission:299` | source-verified |
| Report-day Night | `market-rhythm.ts#advanceMarketRhythmNight:83` | source-verified |

## Complete trace

- **Public tool/action & schema:** five tools registered (`*` reads, M/A/E action).
- **Registration & availability:** `info-economy.ts`/`market-rhythm.ts`; gated by plan/report state.
- **Handler:** records plans/submissions; forecasts are advisory records, not price setters.
- **Engine mutation:** plan/forecast records persist; report-day effects applied once at Night.
- **Scheduler/Night caller:** `advanceMarketRhythmNight` drives report-day scoring.
- **Persisted state/invariants:** unique plan/submission IDs; dated submissions.
- **Observation/alert:** calibration readouts expose replayed accuracy.
- **Ledger/NAV settlement:** no price/physics mutation from forecasts.
- **Exact source symbols:** `marketing-plan.ts#createMarketingPlanRecord/#evaluateMarketingPlan/#createForecastSubmission`, `market-rhythm.ts#advanceMarketRhythmNight`.

**No finding.**
