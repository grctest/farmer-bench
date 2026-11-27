# Stage 1 — Plan and monitor

Stage verdict: **Fully functional by source**.

## Scope

`record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`. | source-verified |
| Reachable | `record_farm_plan`/`get_farm_plan_variance` (farm-plan.ts registry:21/64), `manage_markets` (market-rhythm.ts:24), `get_events` (events.ts:42). | source-verified |
| Executed | Registered once each; plan amendment uses `amend:true` and re-baselines with a supersedes link. | source-verified |
| Effective | `recordFarmPlan` stores a caller-supplied budget transparently; `visibleProfitOpportunities` publishes bounded, tool-linked levers. | source-verified |
| Observable/recoverable | Active events and deadlines are observable with enabling tools (`observe-views.ts:2696`). | source-verified |
| Settled/durable | No cash posting from a plan; it is advisory budget bookkeeping. | source-verified |
| Repeatable/economical | File a plan, then amend it after a bad market report; assert variance re-baselines to the latest revision. / Omit `amend` after a pivot; assert variance remains against the original baseline rather than silently re-baselining. | source-verified |

## Complete trace

- **Public tool / action and schema:** `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`.
- **Registration and availability predicate:** `record_farm_plan`/`get_farm_plan_variance` (farm-plan.ts registry:21/64), `manage_markets` (market-rhythm.ts:24), `get_events` (events.ts:42).
- **Handler:** Registered once each; plan amendment uses `amend:true` and re-baselines with a supersedes link.
- **Engine mutation:** `recordFarmPlan` stores a caller-supplied budget transparently; `visibleProfitOpportunities` publishes bounded, tool-linked levers.
- **Scheduler / Night caller:** No mutation beyond plan state; forecasts/events are dated by tick.
- **Persisted state and invariants:** Plan revision and variance persist; `assertFarmPlanState` bounds records.
- **Observation / alert:** Active events and deadlines are observable with enabling tools (`observe-views.ts:2696`).
- **Ledger / NAV / settlement:** No cash posting from a plan; it is advisory budget bookkeeping.

Exact source symbols: src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries; src/farmbench/engine/farm-plan.ts#recordFarmPlan; src/farmbench/engine/farm-plan.ts#farmPlanVariance; src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities; src/farmbench/engine/observe-views.ts#buildObservationTail.

## Positive path

File a plan, then amend it after a bad market report; assert variance re-baselines to the latest revision.

## Negative / guard path

Omit `amend` after a pivot; assert variance remains against the original baseline rather than silently re-baselining.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
