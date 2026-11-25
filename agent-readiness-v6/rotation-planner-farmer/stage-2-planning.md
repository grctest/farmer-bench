# Stage 2 — Planning — rotation-planner

## Stage verdict

Partially functional.

## Scope

`record_crop_plan` records caller-assumption budgets; `set_tillage_system` records whole-field strategy; `get_field_budget` reads the latest plan; verify field validation, unit integrity, plan IDs/revisions and the separate `record_farm_plan` surface.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `record_crop_plan` `field-work.ts:1221`; `record_farm_plan` `farmPlanToolEntries`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `fieldId`/`field_id`, `cropId`/`crop` aliases; numeric keys camelCase-only | Partial | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `recordCropPlan` `crop-plan.ts:171`; `cropPlanBudget` `:88`; `latestCropPlan` `:246` | Real handler | source-verified |
| Engine mutation | plan appended; budget derived and marked assumption-only | Mutates | source-verified |
| Scheduler / Night caller | none (planning surface) | N/A | source-verified |
| Persisted state / invariants | `assertFarmPlanState` for farm plan; crop-plan seam | Guarded | source-verified |
| Observation | `get_field_budget` readout | Observable | source-verified |
| Ledger / NAV / scoring | budgets remain assumption-only, not engine truth | Correct | source-verified |

## Positive path

`recordFarmPlan` accepts `amend:true` with `revision`/`supersedes` and is validated by `assertFarmPlanState` (`invariants-extra.ts:1324`); `farmPlanVariance` (`farm-plan.ts:172`) is exposed via `registry/farm-plan.ts:87`. Budgets stay explicitly caller-assumption-only.

## Negative / guard path

The `record_crop_plan` handler reads numeric args with `num('plannedAcres')` and no snake_case alias (`field-work.ts:1228`), so `planned_acres` silently becomes 0. `recordCropPlan` drops the prior same-field/year plan without `revision`/`supersedes` or variance reference, so a crop-plan amendment is a silent replace.

## Exact citations

- `src/farmbench/tools/registry/field-work.ts` (`:1221`, `:1228`)
- `src/farmbench/engine/crop-plan.ts#recordCropPlan` (`:171`)
- `src/farmbench/engine/crop-plan.ts#cropPlanBudget` (`:88`)
- `src/farmbench/engine/farm-plan.ts#recordFarmPlan`
- `src/farmbench/engine/farm-plan.ts#farmPlanVariance` (`:172`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-04 | Medium | `record_crop_plan` numeric args camelCase-only and no `amend` forwarding. |
| R-05 | Medium | Crop-plan replacement has no revision/supersedes/variance reference. |
