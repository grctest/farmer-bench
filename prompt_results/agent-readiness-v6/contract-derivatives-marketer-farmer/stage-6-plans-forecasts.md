# Stage 6: Plans and forecasts

Trace plan coherence, dated forecast submissions, replayed market-close scoring and one-time report-day Night effects; forecasts must not alter physics or become prices.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`record_marketing_plan`/`get_marketing_plan`/`submit_forecast`/`get_forecast_calibration` in info-economy.ts (`observe/*`); `manage_markets action=enable` (market-rhythm.ts M/A/E).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | info-economy.ts#infoEconomyToolEntries; market-rhythm.ts#marketRhythmToolEntries | source-verified | Pass |
| Executed | marketing-plan.ts:165/224/299 → info-economy.ts:965/987/1117 | source-verified | Pass |
| Effective | evaluateMarketingPlan replayed market close | source-verified | Pass |
| Night | advanceMarketRhythmNight→finance-system.ts:148 | source-verified | Pass |
| Settled/durable | plan/submission IDs persisted | source-verified | Pass |
| Observable | get_marketing_plan/get_forecast_calibration | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `record_marketing_plan` (`*`), `get_marketing_plan` (`*`), `submit_forecast` (`*`), `get_forecast_calibration` (`*`), `manage_markets` (M/A/E)
- **Registration and availability predicate:** Phase * reads; `manage_markets` M/A/E.
- **Handler / dispatcher validation & normalization:** Handlers call `createMarketingPlanRecord`, `evaluateMarketingPlan` and `createForecastSubmission`.
- **Engine mutation:** Plans/forecasts are records only; no farm physics or price mutation.
- **Scheduler / Night caller:** `advanceMarketRhythmNight` applies one-time report-day effects (market-rhythm.ts:83).
- **Persisted state and invariants:** Dated submissions and plan records persisted with unique IDs.
- **Observation / alert / recovery:** Calibration and plan evaluation visible in reads.
- **Ledger / NAV settlement:** No cash posting from plans or forecasts.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
