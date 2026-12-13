# Stage 1 - Plan and monitor

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`,
`get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`,
`get_observation`.

## Evidence matrix

| Gate | Result | Tool | Registration | Handler / engine | Persisted state | Observation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `record_farm_plan` | one entry, phase per registry | `recordFarmPlan` | `farmPlan.plans[]` | plan + budget in result | `src/farmbench/tools/registry/farm-plan.ts:...`; `src/farmbench/engine/farm-plan.ts:94-157` | source-verified |
| Exposed | Pass | `get_farm_plan_variance` | one entry | `farmPlanVariance` | read-only | revenue/expense/margin variance, obligations, equity | `farm-plan.ts:172-201` | source-verified |
| Exposed | Pass | `get_profit_levers` | one entry | opportunity readout | read | `visibleProfitOpportunities` sorted by relevance, phantom tools dropped | `src/farmbench/tools/registry/profit-levers.ts:21`; `profit-opportunities.ts:1031-1066` | source-verified |
| Exposed | Pass | `get_climate` | one entry | climate read | read | regime/zone data | `src/farmbench/tools/registry/advanced-systems.ts:2700` | source-verified |
| Exposed | Pass | `get_weather_forecast` | one entry | forecast read | read | dated forecast with confidence | `src/farmbench/tools/registry/observe.ts:496` | source-verified |
| Exposed | Pass | `manage_markets` | one entry | `enable`, `calendar`, `bid`, `weight` | `enable` persists rhythm | report calendar, noisy bid | `src/farmbench/tools/registry/market-rhythm.ts:48-...` | source-verified |
| Exposed | Pass | `get_events` | one entry | event read | read | active events with windows | `src/farmbench/tools/registry/events.ts:49` | source-verified |
| Exposed | Pass | `get_observation` | one entry | observation build | read | notices, alerts, next actions | `src/farmbench/tools/registry/observe.ts:315` | source-verified |
| Reachable | Pass | plan filing | one plan per year; a second filing without `amend: true` is `PRECONDITION_FAILED`; `amend` without a prior plan is also refused; cap `MAX_FARM_PLANS` | `recordFarmPlan` | latest selected by revision after superseded filtering | `PRECONDITION_FAILED` / `RECORD_CAP_EXCEEDED` | `farm-plan.ts:109-121,204-224` | source-verified |
| Effective | Pass | plan variance | compares the filed plan with the year-to-date ledger report for the plan's whole year window, plus 30-day obligations and balance-sheet equity | `farmPlanVariance` | read-only | actual vs planned revenue/expense/margin | `farm-plan.ts:172-201` | source-verified |
| Effective | Pass | amendment visibility | `farmPlanAlerts` raises `farmplan:unfiled` and `farmplan:amended` notices from the latest plan | `farmPlanAlerts` | read-only | alert id and revision | `farm-plan.ts:226-253` | source-verified |
| Executed | Pass | dry-run | `record_farm_plan` domain `markets`/`operations`? (see registry) - dry-run wrapper applies only to `DRY_RUN_DOMAINS`; plan tools are not placeholder | n/a | n/a | n/a | `src/farmbench/tools/registry.ts:218-235` | source-verified |
| Observable | Pass | dated information | forecast, market calendar and events are dated reads; no plan tool invents a trigger | n/a | n/a | n/a | stage 2 | source-verified |

## Notes

- A changed plan record is not proof the enterprise ran: `farmPlanVariance`
  reads the ledger, so a pivot that never posted shows no revenue.
- No tool in this stage was executed.
