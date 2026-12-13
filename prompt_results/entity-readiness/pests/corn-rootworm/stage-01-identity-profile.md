# Stage 1 - Identity and profile

Question: does `PEST_PROFILES` load `corn_rootworm` with the published constants, host crops and susceptible stages, and does scouting expose it?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | one profile entry | `src/farmbench/engine/pests.ts:349-362` (`PEST_PROFILES.corn_rootworm`) | source-verified | pass |
| Exposed | hosts corn, corn_early | `pests.ts:353,1250-1291` (`CROP_SPRAY_WINDOWS` covers only dry_bean/barley/potato) | source-verified | pass |
| Effective | temperature band 10/30 °C, 550 degree-days | `pests.ts:354-356` | source-verified | pass |
| Effective | stage gate | `pests.ts:361`; consumed at `src/farmbench/engine/agronomy.ts:948-951` | source-verified | pass |
| Exposed | scouting exposes the profile | `src/farmbench/tools/registry/field-work.ts:747-800` (`scout_field` -> `profileForCropState` -> `pestEpidemiologyAdvice`) | source-verified | pass |
| Effective | no leaf-wetness requirement for insects | `pests.ts:868-902` (disease-only branch), `:832-863` | source-verified | pass |

## Trace

The profile is `{id:'corn_rootworm', name:'Corn rootworm', kind:'insect', cropIds:['corn','corn_early'], baseTempC:10, upperTempC:30, degreeDayThreshold:550, actionThreshold:0.2, treatmentCostCentsPerAcre:2600, treatmentEfficacy:0.75, maxYieldLossPct:0.25, susceptibleStages:['emergence','vegetative']}`. `profileForCropState` (`pests.ts:514-561`) only returns it for its host crops, excludes provisional profiles, honours the stage gate when a stage is supplied, and keeps insertion order as the deterministic tie-break. `scout_field` publishes the selected profile and its advisory epidemiology. There is no corn fungicide/insecticide window entry in `CROP_SPRAY_WINDOWS`, so no crop-window alert exists for this entity; the threshold alert is the observation path (stage 9).

## Verdict

Identity/profile: **fully functional**.
