# 15 Stage 1 — Plan and monitor
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Tool/action | Registration | Handler/engine | Mutation | Night | Read back | Ledger | Symbol | Verdict |
|---|---|---|---|---|---|---|---|---|
| `record_farm_plan` | farm-plan.ts:22 | `recordFarmPlan` farm-plan.ts:94 | safe-integer ≥0 amounts :99-108; acreage finite ≥0 :122-128; **one plan per year unless `amend:true`** (amend without previous → PRECONDITION_FAILED :112-118); revision/supersedes chain :138-143; cap MAX_FARM_PLANS :119 | none (filing) | `get_farm_plan_variance` | none at filing (plan is intent, not cash) | `recordFarmPlan` | Exposed/Executed: pass |
| `get_farm_plan_variance` | farm-plan.ts:64 | `farmPlanVariance` :172 | none | n/a | actuals from `buildFinancialReport` over plan crop-year window :180-186, obligations 30 d, equity from balance sheet :187-200 — **ledger truth, not plan labels** | reads ledger | `farmPlanVariance`, `latestFarmPlan` :204 (superseded-aware) | Effective/Observable: pass |
| `get_profit_levers` | profit-levers.ts:21 phase `*` | `visibleValidatedProfitOpportunities` :31 → `visibleProfitOpportunities` profit-opportunities.ts:924 relevance-sorted, tool-validated :946-947, **returned unsliced** (no truncation in tool :31-33) | none | n/a | levers with prerequisites + caveats :72-76 | none | `visibleProfitOpportunities` | pass |
| `get_climate` / `get_weather_forecast` | weather/advanced registries (lat) | climate/forecast readers | none | climate system systems.ts:159 | forecast reads | none | lat | pass (registration-level) |
| `manage_markets` | market-rhythm.ts:24 (enable/calendar/bid/weight) | market handlers | market state | market system systems.ts:196 | market reads | via sales | `manage_markets` | pass |
| `get_events` / `get_observation` | events/observe registries phase `*` | `buildObservation` observe.ts; events readers | none | events system conditional systems.ts:160-162 | alerts/opportunities | NAV readout | `buildObservation` | pass |

Plan amendment semantics are exactly what a pivoting agent needs: re-file with `amend:true` mid-season, variance still compares against the *latest* non-superseded plan (`latestFarmPlan` :204-219) while actuals come from the ledger. No silent plan replacement: a second non-amend filing in the same year is rejected non-destructively.
