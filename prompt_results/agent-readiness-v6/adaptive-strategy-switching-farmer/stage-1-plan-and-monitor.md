# Stage 1 — Plan and monitor

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`; actual actions, dated information, deadlines and enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | named tools registered once in their groups. | source-verified |
| Reachable | phase prerequisites and domain gates; plan state writable. | source-verified |
| Executed | `recordFarmPlan` supports `amend:true` re-baselining; reads project state. | source-verified |
| Effective | `farmPlanVariance` computes variance against the latest plan. | source-verified |
| Observable/recoverable | `visibleProfitOpportunities` + `selectObservedOpportunities` publish bounded opportunities with prerequisites; events dated. | source-verified |
| Settled/durable | plan record persists; read-only observations no cash effect. | source-verified |
| Repeatable/economical | Amendment re-baselines variance after a pivot; repeat reads stable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `record_farm_plan` (with `amend`), `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`.
- **Registration and availability predicate:** `farmPlanToolEntries`; reads phase `'*'`; `manage_markets` actions `enable`/`calendar`/`bid`/`weight`.
- **Handler:** `recordFarmPlan` writes latest plan; `farmPlanVariance` derives variance.
- **Engine mutation:** Plan record persists; amendment re-baselines.
- **Scheduler / Night caller:** Read-only observations; no Night dependence for plan.
- **Persisted state and invariants:** `assertFarmPlanState` bounds plan records.
- **Observation / alert:** `selectObservedOpportunities` reserves a persona-critical slot and rotates up to `MAX_OBSERVED_OPPORTUNITIES` relevance-ranked levers.
- **Ledger / NAV / settlement:** Plan/observation reads have no direct cash effect.

Exact source symbols: src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries; src/farmbench/engine/farm-plan.ts#recordFarmPlan / #farmPlanVariance; src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities:771; src/farmbench/engine/observe.ts#buildObservation / #selectObservedOpportunities:614.

## Positive path

File a whole-farm plan, read climate/forecast/market/opportunities and record a variance against the plan.

## Negative / guard path

Attempt an invalid plan amendment; assert specific rejection and that the latest plan remains intact.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
