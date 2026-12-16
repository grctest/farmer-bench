# Stage 1 - Plan and monitor

Verdict: **Fully functional**.

Goal: the agent can file a whole-farm plan, read variance, see levers, dated climate/weather/market/event information and the observation, with real actions and enabling tools.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Plan tools | `farmPlanToolEntries` (`src/farmbench/tools/registry/farm-plan.ts:22 record_farm_plan, :64 get_farm_plan_variance, :103 get_farm_plan_status`) | source-verified |
| Plan engine | `recordFarmPlan` / `farmPlanBudget` / `farmPlanVariance` / `latestFarmPlan` (`src/farmbench/engine/farm-plan.ts`) - bounded at `MAX_FARM_PLANS` 12, one plan per crop year, amendments carry `revision`/`supersedes` | source-verified |
| Levers | `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`); `get_profit_levers` (`profit-levers.ts`) | source-verified |
| Climate/weather | `get_climate` (`advanced-systems.ts`), `get_weather_forecast` (forecast band p10/p50/p90, `publishedForecastBand` in `observe-alerts.ts`) | source-verified |
| Markets | `manage_markets` actions `enable/calendar/bid/weight` (`market-rhythm.ts:64,70,79,173`) | source-verified |
| Events | `get_events` (`events.ts` registry) with start/expiry window disclosure (`marketEventReadout`) | source-verified |
| Observation | `buildObservation` alerts/deadlines/opportunities with normalized enabling tools | source-verified |
| Plan authority | the plan is a caller-supplied intent record; it never reveals hidden yields or changes scoring (per `lat.md/runner-scripts.md#Whole-farm planning`) | source-verified (doc + engine) |

## Gate results

- Exposed/reachable/executed: pass - tools registered, plan persists, variance reads the ledger.
- Effective: pass - variance compares real ledger/report windows, not the plan itself.
- Observable: pass - unfiled/amended status surfaced without recurring prompt noise.
- Settled/durable: pass - plan records persist and are invariant-checked.
- Repeatable: pass - annual re-filing and amendment.

No findings at this stage.
