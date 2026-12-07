# Stage 7 — Re-baselining

Record a second same-year plan after the pivot; does it supersede the first as the queryable baseline?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `record_farm_plan` with `amend:true` |
| Registration/availability | `farm-plan.ts:22` |
| Handler | `recordFarmPlan` (`farm-plan.ts:112-145`) |
| Engine mutation | appends revision with `supersedes` |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `FarmPlanState.plans` |
| Observation/alert | `farmplan:amended` low alert (`farm-plan.ts:244-252`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/farm-plan.ts:112-145`, `204-224` |
| Evidence class | source-verified |

## Trace

With `amend:true` and a prior same-year plan, `recordFarmPlan` creates `revision = previous.revision + 1` and `supersedes = previous.id` (`farm-plan.ts:138-143`). `latestFarmPlan` excludes superseded ids and returns the highest revision (`:211-223`), so the new plan becomes the queryable baseline; `get_farm_plan_status` and `get_farm_plan_variance` read through it (`farm-plan.ts:74-79`, `114-116`). A non-amend second plan is correctly refused (`:116-118`).
