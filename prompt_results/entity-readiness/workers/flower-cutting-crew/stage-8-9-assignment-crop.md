# Flower cutting crew stages 8-9: assignment/observation and crop interaction

## Stage 8 - Task assignment, delegation and observation

| Item | Evidence | Class |
| --- | --- | --- |
| `TASK_KIND_SPECS` and `setStandingDuty` | `src/farmbench/engine/task-assignments.ts` (cited by prompt) | source-verified |
| `delegation` / `ORG_OWNER_ID` | `src/farmbench/engine/delegation.ts` (imported by labor-system) | source-verified |
| `buildObservation` flower enterprise view | `src/farmbench/engine/observe-views.ts:4116` | source-verified |
| `flower_cut` care-task keys | `src/farmbench/engine/workforce.ts:101`, `:122` | source-verified |
| `CareTask` vocabulary does not include `flower_cut` | `src/farmbench/engine/care.ts:22` | source-verified |

The cut assignment, hours and prerequisites are visible through the flower enterprise view and the work-order status. The `flower_cut` entries in the care-task maps are unreachable because the care tool validates `CARE_TASKS` (`src/farmbench/tools/registry/animal-care.ts:432`). Verdict: **partially functional** (FCC-05, Low).

## Stage 9 - Interaction with the crop and implement

| Item | Evidence | Class |
| --- | --- | --- |
| `applyCropWorkOrderCompletion` completes the cut | `src/farmbench/engine/crop-completion.ts:1520` | source-verified |
| Bunch/grade state persisted on the lot | `src/farmbench/engine/crop-completion.ts:1537` | source-verified |
| Flower cutter header gate | `src/farmbench/engine/scheduler/machine-capability.ts:886` | source-verified |
| `flowerHarvestHeaderAllowed` crop scope | `src/farmbench/engine/application-constraints.ts:1478` | source-verified |
| Cut cycle persists `cutsThisYear` | `src/farmbench/engine/crop-completion.ts:1587` | source-verified |
| Fatigue/skill persisted on the worker | `src/farmbench/engine/labor.ts:171` | source-verified |

A crewed cut changes persisted crop state (lot minted, cut counter advanced, field cleared on the final cut). Verdict: **fully functional**, with the qualification caveat from stage 2.
