# Stage 2 - Planning

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional, with one read defect.** `record_crop_plan` validates the
field and numbers, supports amend with revisions/supersedes and a record cap,
and its budget is explicitly assumption-only. `get_field_budget` can return a
prior year's plan because the "latest" lookup ignores the year.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `record_crop_plan` | `field-work.ts:1802` | field_work entry | writes `cropPlans.plans` | - | bounded | plan + budget | - | `src/farmbench/tools/registry/field-work.ts:1802`; `engine/crop-plan.ts:292-370` | source-verified |
| Exposed | `get_field_budget` | `field-work.ts:1910` | entry | none | - | reads plan | budget/variance | - | `field-work.ts:1910-1940` | source-verified |
| Exposed | `set_tillage_system` | `field-work.ts:1692` | entry | field tillage | - | field | - | - | `field-work.ts:1692` | source-verified |
| Exposed | `record_farm_plan` | `farm-plan.ts:22` | farm-plan entry | writes `farmPlan.plans` | - | bounded | variance | - | `src/farmbench/tools/registry/farm-plan.ts:22`; `engine/farm-plan.ts:94-165` | source-verified |
| Executed | field validation | - | `recordCropPlan` | refuses unknown field | - | - | `UNKNOWN_FIELD` | - | `crop-plan.ts:302-305` | source-verified |
| Executed | numeric integrity | - | - | finite, non-negative | - | - | `VALIDATION_ERROR` | - | `crop-plan.ts:315-325` | source-verified |
| Executed | amend | `amend` forwarded | - | revision+1, supersedes | - | cap `MAX_CROP_PLANS` | `PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED` | - | `crop-plan.ts:326-358` | source-verified |
| Effective | budget | - | `cropPlanBudget` | none | - | - | `assumptionOnly: true`, `basis: agent assumptions` | no posting | `crop-plan.ts:160-214` | source-verified |
| Defect | latest lookup | - | `latestCropPlan` | none | - | filters field only | - | - | `crop-plan.ts:373-387`; `field-work.ts:1919` | source-verified |
| Executed | farm plan | - | `recordFarmPlan` | one per year unless amend | - | cap, revision | `PRECONDITION_FAILED` | - | `farm-plan.ts:94-165` | source-verified |
| Effective | farm variance | - | `farmPlanVariance` | none | - | ledger-derived | - | read-only | `farm-plan.ts:172-253` | source-verified |

## Trace

- `record_crop_plan` refuses an unknown field, empty ids, flower crops
  (per-bushel budget), non-finite/negative numbers, amend without a prior
  plan, and a full plan store; it records a plan with a year-stamped id,
  revision and `supersedes` (`crop-plan.ts:292-370`).
- `cropPlanBudget` labels every figure as an agent assumption and never reads
  hidden yield/price data (`crop-plan.ts:160-214`).
- `record_farm_plan` allows exactly one plan per year unless `amend: true`,
  which requires a prior plan; the variance read is ledger-derived for that
  plan's year (`farm-plan.ts:94-253`).

## Findings

- **RP-05 (Medium).** `latestCropPlan` filters by field only and picks the
  highest revision (`crop-plan.ts:373-387`). A prior-year plan with revision 2
  beats this year's revision 0, so `get_field_budget`
  (`field-work.ts:1919`) shows stale figures. Fix: filter to the current
  year first, then revision.
- **RP-06 (Low).** Crop-plan ids use `plans.length + 1`; after a replace the
  length is unchanged, so uniqueness rests on the year stamp and the
  prior-removal order. A monotonic sequence would be safer
  (`crop-plan.ts:339-358`).
