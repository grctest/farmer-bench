# Stage 1 - Identity and profile

Question: does `PEST_PROFILES` load `white_mould` with the published constants, host crop and stage gate, and does scouting expose it?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | one profile entry | `src/farmbench/engine/pests.ts:392-406` | source-verified | pass |
| Exposed | host soybean | `pests.ts:396` | source-verified | pass |
| Effective | 5/28 °C, 380 degree-days, 16 h wetness | `pests.ts:397-400` | source-verified | pass |
| Effective | stage gate flowering/grain_fill | `pests.ts:405`; `src/farmbench/engine/agronomy.ts:948-951` | source-verified | pass |
| Exposed | scouting exposes the profile | `src/farmbench/tools/registry/field-work.ts:747-800` | source-verified | pass |
| Effective | no soybean fungicide window | `pests.ts:1250-1291` | source-verified | gap (WLD-WM-M1) |

## Trace

Profile: `{id:'white_mould', name:'Soybean white mould', kind:'disease', cropIds:['soybean'], baseTempC:5, upperTempC:28, degreeDayThreshold:380, leafWetnessThresholdHours:16, actionThreshold:0.2, treatmentCostCentsPerAcre:2800, treatmentEfficacy:0.55, maxYieldLossPct:0.22, susceptibleStages:['flowering','grain_fill']}`. `profileForCropState` returns it only for soybean in those stages (unless a persisted id overrides), excludes provisional profiles and uses insertion order as tie-break. There is no `CROP_SPRAY_WINDOWS.soybean` entry, so no flowering-window alert exists for this disease.

## Verdict

Identity/profile: **fully functional**.
