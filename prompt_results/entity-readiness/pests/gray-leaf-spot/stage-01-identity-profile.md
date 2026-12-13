# Stage 1 - Identity and profile

Question: does `PEST_PROFILES` load `gray_leaf_spot` with the published constants, host crops and stage gate, and does scouting expose it?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | one profile entry | `src/farmbench/engine/pests.ts:377-391` | source-verified | pass |
| Exposed | hosts corn, corn_early | `pests.ts:381` | source-verified | pass |
| Effective | 10/30 °C, 480 degree-days, 12 h wetness | `pests.ts:382-385` | source-verified | pass |
| Effective | stage gate vegetative/flowering/grain_fill | `pests.ts:390`; `src/farmbench/engine/agronomy.ts:948-951` | source-verified | pass |
| Exposed | scouting exposes the profile | `src/farmbench/tools/registry/field-work.ts:747-800` | source-verified | pass |
| Effective | no corn fungicide window | `pests.ts:1250-1291` (`CROP_SPRAY_WINDOWS` has only dry_bean, barley, potato) | source-verified | gap (WLD-GLS-L3) |

## Trace

Profile: `{id:'gray_leaf_spot', kind:'disease', cropIds:['corn','corn_early'], baseTempC:10, upperTempC:30, degreeDayThreshold:480, leafWetnessThresholdHours:12, actionThreshold:0.22, treatmentCostCentsPerAcre:3000, treatmentEfficacy:0.65, maxYieldLossPct:0.18, susceptibleStages:['vegetative','flowering','grain_fill']}`. `profileForCropState` returns it only for corn hosts and only inside those stages, excludes provisional profiles and uses insertion order as tie-break. Scouting publishes it; no crop-window alert is configured for corn.

## Verdict

Identity/profile: **fully functional**.
