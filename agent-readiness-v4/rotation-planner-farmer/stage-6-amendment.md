# Stage 6 — Amendment (rotation planner, v4)

The whole-farm amendment crash is fixed; crop-plan amendment is still a silent replace.

**Works (FIXED F-02).** `recordFarmPlan` (`src/farmbench/engine/farm-plan.ts:109-154`) now accepts `amend:true` only when a current-year plan exists, appending `revision`/`supersedes` (`:138-143`). `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1321-1366`) now keys uniqueness on one non-superseding plan per year and validates revision/supersede chains instead of rejecting all duplicate `yearIndex` values. Seed-1 probe: `record_farm_plan` → `amend:true` → `end_phase` all returned OK.

**Still broken (F-08).** `recordCropPlan` (`src/farmbench/engine/crop-plan.ts`) still filters out the prior same-field/year plan and appends a fresh plan with no `revision`/`supersedes` or reference-based variance, and `cropPlanBudget`'s reference fields are never passed by the tools. Source-verified, runtime not re-probed.
