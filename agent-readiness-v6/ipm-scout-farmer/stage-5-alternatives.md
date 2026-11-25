# Stage 5: Alternatives — ipm-scout-farmer

## Stage verdict

Partially functional (beneficials/weedwork real — source-verified)

## Scope

`release_beneficials` and `start_work_order operation=weed tool=weeder|hoe` plus activation: target-pest matching, persistence/expiry, spray disruption, crop/tool eligibility, labour/fuel/wear costs and real seedbank effects.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `release_beneficials` (`field-work`) and `start_work_order` (`scheduler`, M/A/E) — registered entries | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `beneficialId`, `fieldId`, `tool`, `operation`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/capacity gates; unknown beneficial/tool returns a typed rejection | source-verified |
| Handler | `beneficials.ts#releaseBeneficials#beneficialSuppression`; `createOperationWorkOrder` for weeder/hoe | source-verified |
| Engine mutation | Release stores a bounded dated field record and posts cost; weed completion applies `weedCompletionCharges` and seedbank effects | source-verified |
| Scheduler / Night caller | Scheduler completes bound alternative work; a spray can disrupt an active beneficial release | source-verified |
| Persisted state / invariants | Beneficial records and work orders bounded by invariants | source-verified |
| Observation / alert | `buildObservation` exposes releases and work orders with enabling tools | source-verified |
| Ledger / NAV / scoring | Labour/fuel/wear post once; `beneficialFieldFactor`/seedbank changes feed `fieldPestQuality` and later NAV | source-verified |

## Positive path

Releasing a target-matched beneficial suppresses its pest guild for the published window and reduces damage in `fieldPestQuality` without a spray.

## Negative / guard path

A mismatched target pest gives no suppression; an expired release is ignored; a duplicate work order cannot double-charge labour/fuel/wear.

## Exact source citations

- src/farmbench/engine/beneficials.ts#releaseBeneficials#beneficialSuppression
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder
- src/farmbench/engine/agronomy.ts#weedCompletionCharges#fieldPestQuality

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
