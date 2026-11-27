# Stage 7 — Decision effect

## Question

Does a forecast change a work order or marketing decision with observable value?

## Intended contract (docs)

`lat.md/weather.md#Forecasts` (lines 13–17) frames intervals as planning inputs; `lat.md/marketing-channels.md#Marketing plans` (lines 27–29) frames forecast submissions as accuracy measurement; `lat.md/scheduler.md#Work orders` (lines 7–11) says work orders are the single mutation path for field/livestock operations; `lat.md/runner-scripts.md#Lifecycle drivers` (line 17) admits there is "no forecast-access hook" for `oracle_partial`.

## What works

- The forecast tool's own description is honest: `src/farmbench/tools/registry/info-economy.ts#submit_forecast:1012-1013` says forecasts "never change farm physics". A reader can tell the channel is advisory before spending a call on it.
- Marketing plans are real records with a real scorer: `record_marketing_plan` → `createMarketingPlanRecord` (`src/farmbench/engine/marketing-plan.ts:67`) → `evaluateMarketingPlan:126`, which grades plan-vs-planted-acre coherence. The `--seed 1` probe recorded revision 1 with grade `stale`.
- Weather forecasts do have a real *information* effect through sensors: `get_weather_forecast` narrows its bands when `weatherSensorMultiplier < 1`, so a purchased station changes what the agent sees (although Stage 2 shows that narrowing can corrupt the interval).

## What is broken or missing for an AI agent

- **No consumer of a submitted forecast exists outside the calibration readers.** `grep` for `forecastSubmissions|.forecasts` across `src/farmbench` finds only: the type declarations (`info-state.ts:151`), the invariant call (`invariants-sensing-marketing-water.ts:75`), the writer in `submit_forecast` (`info-economy.ts:1070-1092`), a count in `get_value_of_information:162`, and the two calibration reads (`info-economy.ts:1125`, `info-value.ts:108`). Nothing in the scheduler, crop tools, marketing tools, or settlement reads a submitted value.
- **The marketing plan is not forecast-driven.** `evaluateMarketingPlan` uses only planted acres, planned shares, and the recorded strategy; it never reads `forecastSubmissions`. An accurate price forecast cannot improve the plan grade or change a sale decision.
- **No benchmark control exercises forecast advantage.** `src/farmbench/runner/lifecycle-drivers.ts:116-120` documents `oracle_partial` as reusing the survivalist script with no forecast hook, so the benchmark cannot measure whether skill pays.
- **Observable value is zero.** The probe completed a 365-day year with two submitted forecasts; the NAV change (−1,760,307 cents) is ordinary nightly settlement, and no work order, ledger posting, or contract was created by the forecasts. Finding [F6](findings-and-fixes.md#f6-medium).

## Fix

1. If forecasts are intended to be advisory, state that plainly in `lat.md/marketing-channels.md#Marketing plans` and `lat.md/weather.md#Forecasts` (replace "measure forecast accuracy" with "display self-reported skill, no decision effect") so agents do not expect a scored advantage.
2. If they are intended to matter, add a `set_forecast_policy` tool that binds a submitted variable/value to a concrete decision rule (e.g. `irrigate` when forecast precip is below a threshold, or adjust `contractSharePct` when forecast price exceeds target), posts a work order or plan revision through the existing mutation path, and exposes the triggering forecast id in the result.
3. Give `oracle_partial` a real forecast-access variant and compare its NAV against the non-forecast control under the same seed.

## Evidence citations

`src/farmbench/tools/registry/info-economy.ts#submit_forecast:1012-1013`, lines 1070–1092; `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan:126`; `src/farmbench/runner/lifecycle-drivers.ts:116-120`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:75`; `--seed 1` probe fields `RECORD_MARKETING_PLAN`, `SEASON`, `FORECAST_STATE_SEAM`.
