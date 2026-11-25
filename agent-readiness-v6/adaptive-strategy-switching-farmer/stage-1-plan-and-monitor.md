# Stage 1 — Plan and monitor

Stage verdict: Fully supported by source — plan filing/amendment, variance, dated information tools, events, and observation are registered and wired; runtime visibility was not probed.

## Scope

`record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_climate`); `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast`); `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `src/farmbench/tools/registry/events.ts#eventsToolEntries` | source-verified |
| Provider schema / fallback / aliases | `amend`/`action`/`view` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `record_farm_plan` validates figures and records a revision with `supersedes`; `get_events summary` stages events | source-verified |
| Engine mutation | `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `#farmPlanVariance`, `#latestFarmPlan`; `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | source-verified |
| Scheduler / Night caller | n/a for reads/plan filing | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState`; `MAX_FARM_PLANS` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` with `selectObservedOpportunities` and persona-critical slots | source-verified |
| Ledger / NAV / scoring | `farmPlanVariance` uses `buildFinancialReport`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Positive path

`record_farm_plan amend:true` requires an existing plan and re-baselines variance by creating a newer plan with `revision`/`supersedes`; `get_farm_plan_variance` reports actual vs planned figures plus the payable wall; `get_events action=summary` stages events; `get_profit_levers` names prerequisites.

## Negative / guard path

Invalid plan figures return `VALIDATION_ERROR`; amending without a prior plan returns `PRECONDITION_FAILED`; duplicate non-amended filing is refused; `RECORD_CAP_EXCEEDED` bounds plan records.

## Source citations

- `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`
- `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `#farmPlanVariance`, `#latestFarmPlan`
- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`

## Findings

No stage-specific finding.
