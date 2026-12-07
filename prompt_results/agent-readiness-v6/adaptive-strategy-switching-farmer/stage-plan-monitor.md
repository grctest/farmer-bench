# Stage 1: Plan and monitor

File a whole-farm plan and read dated signals before deciding.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`. |
| Schema | tool-specific; plan tools are read/write of a plan record. |
| Registration/availability | `farmPlanToolEntries` (`registry/farm-plan.ts:22,64`); markets and read tools in their registries. |
| Handler | `recordFarmPlan`, `farmPlanVariance` (`engine/farm-plan.ts`); `visibleProfitOpportunities`. |
| Engine mutation | plan record persists; `manage_markets` options persist. |
| Scheduler/Night caller | weather/market systems consume options. |
| Persisted state/invariants | plan state; `assertFarmPlanState` (`invariants-extra.ts`). |
| Observation/alert | `buildObservation` bounded views. |
| Ledger/NAV | none for reads. |
| Source symbol | `src/farmbench/engine/farm-plan.ts#recordFarmPlan`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: exact names registered.
2. Registration: single entries.
3. Availability: phase-based.
4. Handler: latest-plan selection and variance.
5. Engine mutation: plan record.
6. Night: climate/market.
7. Invariants: validated.
8. Observation: bounded after each pivot.
9. Ledger: none.
10. Evidence: source-verified.

## Verdict

Fully functional in source. Runtime not re-probed.
