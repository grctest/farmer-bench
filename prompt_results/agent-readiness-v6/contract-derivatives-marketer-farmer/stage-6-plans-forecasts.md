# Stage 6 — Plans and forecasts

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `info-economy.ts#record_marketing_plan/#submit_forecast`; `observability.ts#get_marketing_plan/#get_forecast_calibration`; `market-rhythm.ts#manage_markets(action=enable)` | one entry each | source-verified |
| Reachable | plan/forecast keys admitted | source-verified |
| Executed | `marketing-plan.ts#createMarketingPlanRecord/#evaluateMarketingPlan/#createForecastSubmission` | live | source-verified |
| Effective | `advanceMarketRhythmNight:83` report-day effect once; forecasts do not alter physics/prices | source-verified |
| Observable | plan/calibration reads | source-verified |
| Settled | one Night posting | source-verified |
| Repeatable | dated submissions replayed against market close | source-verified |

## Complete trace

Plan coherence, dated forecast submissions and replayed market-close scoring are wired; `manage_markets action=enable` drives one-time report-day Night effects. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
