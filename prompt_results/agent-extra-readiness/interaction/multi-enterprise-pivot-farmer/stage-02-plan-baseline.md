# Stage 2 — Plan baseline

Trace `recordFarmPlan`; does the first whole-farm plan persist as a real, queryable baseline?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `record_farm_plan` (order 97.1, `M/A/E`) |
| Registration/availability | `farm-plan.ts:22` |
| Handler | `recordFarmPlan` (`engine/farm-plan.ts:94-157`) |
| Engine mutation | appends to `extendedSystems.farmPlan.plans` (`farm-plan.ts:148-154`) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `FarmPlanState.plans` |
| Observation/alert | `farmPlanAlerts` unfiled/amended (`farm-plan.ts:227-253`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/farm-plan.ts:94` |
| Evidence class | source-verified |

## Trace

`recordFarmPlan` validates non-negative safe-integer money (`farm-plan.ts:99-108`), rejects a second non-amend plan for the year with `PRECONDITION_FAILED` (`:112-118`), enforces `MAX_FARM_PLANS` (`:119-121`) and persists `FARMPLAN-<year>-<n>` into `extendedSystems.farmPlan` (`:129-154`). It is queryable through `latestFarmPlan` (`:204-224`), `get_farm_plan_variance` and `get_farm_plan_status` (`farm-plan.ts:61-120`). The baseline is real and persisted.
