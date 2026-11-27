# Stage 6 — Amendment — rotation-planner

## Stage verdict

Partially functional.

## Scope

Test per-field plan replacement/revision and whole-farm `record_farm_plan amend:true` re-baselining after a mid-season change; verify whether the public `record_crop_plan` handler forwards `amend`, and whether `supersedes`/variance update.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `record_farm_plan`, `record_crop_plan` M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `amend`, `planId`, `supersedes` keys for farm plan | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `recordFarmPlan` `farm-plan.ts:109-154`; crop-plan handler `field-work.ts:1221` | Real handler | source-verified |
| Engine mutation | revision/supersedes appended for farm plan `:138-143` | Mutates | source-verified |
| Scheduler / Night caller | none | N/A | source-verified |
| Persisted state / invariants | `assertFarmPlanState` validates revisions `invariants-extra.ts:1324` | Guarded | source-verified |
| Observation | `farmPlanVariance` readout `registry/farm-plan.ts:87` | Observable | source-verified |
| Ledger / NAV / scoring | no direct cash | N/A | source-verified |

## Positive path

`record_farm_plan amend:true` validates against a prior current-year plan and appends `revision`/`supersedes`; `assertFarmPlanState` uses `currentByYear`/`supersededTargets` so revisions do not crash the invariant, and `farmPlanVariance` re-baselines.

## Negative / guard path

The `record_crop_plan` handler constructs its argument object without `amend`/`supersedes` (`field-work.ts:1221-1239`), and `recordCropPlan` drops the prior same-field/year plan. A mid-season crop-plan change silently replaces the plan with no variance trail.

## Exact citations

- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (`:109`)
- `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState` (`:1324`)
- `src/farmbench/engine/farm-plan.ts#farmPlanVariance` (`:172`)
- `src/farmbench/tools/registry/field-work.ts` (`:1221`)
- `src/farmbench/engine/crop-plan.ts#recordCropPlan` (`:171`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-05 | Medium | Crop-plan amendment is a silent replace; handler does not forward `amend`. |
