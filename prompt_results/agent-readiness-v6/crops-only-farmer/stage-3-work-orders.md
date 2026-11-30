# Work orders — crops-only farmer

**Verdict: Fully functional for technical work orders — economics unproven (CRO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `plant_field`/`spray_field`/`fertilise_field`/`apply_lime`/`irrigate_field`/`harvest_field`, `activate_work_order`, scheduler tools | registries + fallbacks live | source-verified |
| Proposal | `createWorkOrder:480` | binds or queues with activation path | source-verified |
| Scheduler | `runScheduler:600` | qualification/capacity real | source-verified |
| Lifecycle | `advanceWorkOrder`/`completeWorkOrder`/`isOrderCoverageComplete` | start/pause/resume/cancel live | source-verified |
| Scouting | `scout_field`/`soil_test` are direct actions | records + costs live | source-verified |

## Trace

Proposals bind or queue, activation is actionable, and scheduler qualification/capacity are real. Paused/overdue orders resume or cancel with costs. No persona profitability claim (CRO-01).

## How to fix

Add crops-only seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
