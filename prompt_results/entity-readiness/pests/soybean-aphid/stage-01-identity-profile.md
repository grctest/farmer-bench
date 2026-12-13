# Stage 1 - Identity and profile

Question: does `PEST_PROFILES` load `soybean_aphid` with the published constants, host crop and stage gate, and does scouting expose it?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | one profile entry | `src/farmbench/engine/pests.ts:363-376` | source-verified | pass |
| Exposed | host soybean | `pests.ts:367`; no aphid entry in `CROP_SPRAY_WINDOWS` (`:1250-1291`) | source-verified | pass |
| Effective | 8/30 °C, 420 degree-days | `pests.ts:368-370` | source-verified | pass |
| Effective | stage gate vegetative/flowering | `pests.ts:375`; consumed at `src/farmbench/engine/agronomy.ts:948-951` | source-verified | pass |
| Exposed | scouting exposes the profile | `src/farmbench/tools/registry/field-work.ts:747-800` | source-verified | pass |
| Effective | insect path does not need leaf wetness | `pests.ts:832-863,869-902` | source-verified | pass |

## Trace

Profile: `{id:'soybean_aphid', kind:'insect', cropIds:['soybean'], baseTempC:8, upperTempC:30, degreeDayThreshold:420, actionThreshold:0.18, treatmentCostCentsPerAcre:2200, treatmentEfficacy:0.8, maxYieldLossPct:0.2, susceptibleStages:['vegetative','flowering']}`. `profileForCropState` returns it only for soybean, excludes provisional profiles, honours the stage gate, and keeps insertion order as tie-break. `scout_field` publishes the selected profile and advisory epidemiology. There is no soybean fungicide window in `CROP_SPRAY_WINDOWS`; the threshold alert is the observation path.

## Verdict

Identity/profile: **fully functional**.
