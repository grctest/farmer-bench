# Stage 1 — Plan and monitor

**Current state: works, with one advisory residue.** The agent can file a whole-farm plan, read variance, and pull levers/climate/market state through public tools.

`record_farm_plan` accepts an `amend:true` path with `revision`/`supersedes` (`src/farmbench/engine/farm-plan.ts:112-145`, type fields at `:28-31`). The v3 CRITICAL defect — a second plan per year being rejected by `assertFarmPlanState` — is **FIXED**: the invariant is now revision-aware (`src/farmbench/engine/state/invariants-extra.ts:1314-1369`, specifically `:1349-1366`) and a valid amendment also emits a `farmplan:amended` alert (`farm-plan.ts:244-249`). `get_farm_plan_variance` resolves a requested `planId` before falling back to `latestFarmPlan`, so re-baselined variance is readable.

`get_profit_levers` and `Observation.opportunities` carry labelled levers with prerequisites; `visibleProfitOpportunities` relevance-sorts and `buildObservation` takes the top four, so opportunities rotate to newly active domains (v3 N1 FIXED). `get_climate`, `manage_markets` and event summaries are pull-reachable.

**Remaining gap (S1):** `get_observation` is intentionally suppressed in reflection, and there is no push alert for climate regime shifts (`weather.ts` draws a regime but emits no notice); staged event summaries are reachable only via `get_events action=summary|stages`. `noticeEnablingTool` still covers five codes (`src/farmbench/engine/observe-alerts.ts:1034-1047`). **Fix:** emit `CLIMATE_REGIME_CHANGED`, fold staged summaries into `allAlerts`, extend enabling-tool hints. Source-verified, runtime not re-probed.
