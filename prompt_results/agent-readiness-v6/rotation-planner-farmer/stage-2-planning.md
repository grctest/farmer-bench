# Stage 2 — Planning

**Verdict: partially functional.** Crop and farm plans persist with unique ids and validation, but `record_crop_plan` drops `amend`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `record_crop_plan`, `set_tillage_system`, `get_field_budget`, `record_farm_plan` | source-verified |
| Reachable | pass | field must exist; flower crops refused (`NON_BUSHEL_LOT_CODE`) | source-verified |
| Executed | pass | `recordCropPlan` (`crop-plan.ts:287`), `recordFarmPlan` (`farm-plan.ts`) | source-verified |
| Effective | partial | numbers validated finite/non-negative; plan id `CROPPLAN-<year>-<n>`; same-year re-record supersedes. `amend` is never forwarded by the handler (RP-4) | source-verified |
| Observable | pass | returns plan and budget; `get_field_budget` reads the latest |
| Settled/durable | pass | `MAX_CROP_PLANS` cap; `assertFarmPlanState` invariant; plans persist by year |

## Trace

- Tools: `record_crop_plan` (`field-work.ts:1803`), `record_farm_plan` (`farm-plan.ts:27`), `set_tillage_system`, `get_field_budget`.
- Engine: `recordCropPlan` (`crop-plan.ts:287`), `cropPlanBudget`, `latestCropPlan` (387), `recordFarmPlan`, `farmPlanVariance`.
- Persisted state: `extendedSystems.cropPlans.plans`, farm plan with revision/supersedes.
- Observation: `get_field_budget` returns the latest plan for the field.
- Ledger/NAV: none; budgets are caller assumptions.

## Notes

- RP-4: the handler builds its input without `amend`, so `recordCropPlan`'s `plan.amend === true` branch (including `PRECONDITION_FAILED` when no prior plan exists) is dead from the public surface. Same-year re-recording still supersedes because `prior` is matched by field and year.
- The whole-farm plan does forward `amend` (`farm-plan.ts:46`) and re-baselines with a `supersedes` link; the crop plan does not.
- Planned acres are not validated against field acres: the plan is explicitly a caller-assumption budget, not engine truth.
