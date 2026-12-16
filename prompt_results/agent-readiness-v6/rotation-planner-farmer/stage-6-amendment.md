# Stage 6 — Amendment

**Verdict: partially functional.** The whole-farm plan amends and re-baselines; the per-field crop plan cannot amend from the public tool, though same-year re-record still revisions.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `record_farm_plan` documents `amend:true`; `record_crop_plan` exists | source-verified |
| Reachable | pass | both are M/A/E tools | source-verified |
| Executed | partial | `record_farm_plan` forwards `amend` (`farm-plan.ts:46`); `record_crop_plan` never reads it (`field-work.ts:1809-1829`) | source-verified |
| Effective | partial | farm plan variance updates; crop plan revision/supersedes happen only because `prior` is matched by field+year | source-verified |
| Observable | pass | responses include plan/budget and farm variance | source-verified |
| Settled/durable | pass | plan history and supersedes links persist; `assertFarmPlanState` | source-verified |

## Trace

- Tools: `record_crop_plan` (`field-work.ts:1803`), `record_farm_plan` (`farm-plan.ts:27`).
- Engine: `recordCropPlan` (`crop-plan.ts:287`), `recordFarmPlan`, `farmPlanVariance`.
- Persisted state: crop plans with `revision`/`supersedes`, farm plan revisions.
- Observation: `get_field_budget` latest plan; farm variance read.
- Ledger/NAV: none (assumption budgets).

## Notes

RP-4: `amend:true` on `record_crop_plan` is silently ignored; it neither refuses without a prior plan nor changes the revision logic. Actual planting/history divergence from a plan is not compared by the engine - the plan remains a caller budget, and `farmPlanVariance` is the only variance read.
