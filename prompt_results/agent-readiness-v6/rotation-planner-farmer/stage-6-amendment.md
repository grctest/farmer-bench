# Stage 6 — Amendment

Test per-field plan revision and whole-farm re-baselining after a mid-season
change.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `record_crop_plan` and `record_farm_plan`. |
| Reachable | Same as Stage 2. |
| Executed | `recordFarmPlan` forwards `amend` (farm-plan.ts registry:46) and the engine enforces amend-only-if-prior (farm-plan.ts:112-118), setting `supersedes`. `recordCropPlan` engine supports `amend` (crop-plan.ts:332) but the handler never forwards it (field-work.ts:1785-1801). |
| Effective | Farm plan revision increments and links to the prior plan. Per-field revision also happens on any re-record of the same field/year even without `amend` (crop-plan.ts:352-357). |
| Observable/recoverable | `get_farm_plan_variance` reports variance against realized ledger; `get_field_budget` reports ledger variance. |
| Settled/durable | `MAX_FARM_PLANS` / `MAX_CROP_PLANS` caps; `assertFarmPlanState`. |
| Repeatable/economical | A second amendment is allowed for the farm plan. |

## Per-stage trace

- **Tool/schema:** `record_crop_plan` (no `amend` in handler),
  `record_farm_plan {..., amend?}`.
- **Handler:** `src/farmbench/tools/registry/field-work.ts`,
  `src/farmbench/tools/registry/farm-plan.ts`.
- **Engine mutation:** `extendedSystems.cropPlans`, `extendedSystems.farmPlan`.
- **Persisted state/invariants:** `assertFarmPlanState` (invariants-extra.ts).
- **Observation/alert:** variance tools.
- **Ledger/NAV:** variance reads ledger and inventory.
- **Source symbol:** `src/farmbench/engine/crop-plan.ts#recordCropPlan`,
  `src/farmbench/engine/farm-plan.ts#recordFarmPlan`, `#farmPlanVariance`.
- **Evidence class:** source-verified.

## Notes

Actual planting/history divergence from the plan is transparent through
`cropPlanLedgerVariance` and `farmPlanVariance`, both reading real ledger
figures rather than caller labels. Finding R-06 covers the missing `amend`
forwarding.
