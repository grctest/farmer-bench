# Stage 3 - Seedbed and downforce

Goal: `plant_field` arguments `planterDepthIn`, `downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa`; `plantingSeedbedFactor` consumes depth, population, downforce and saturation; no separate public seedbed-preparation tool; plate/meter mismatches traced beyond warnings.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Whole-field depth | validated number (`registry-work-order-planting.ts:942-960`), persisted to effectData (`:1349-1350`) | source-verified |
| Whole-field downforce | positive psi validated (`:1175-1188`), persisted (`:1358`) | source-verified |
| Whole-field plate | substring check against the crop id (`:1202-1217`); `PLATE_MISMATCH` with `configure_machine` | source-verified |
| Whole-field meter | substring check (`:1219-1234`); `METER_MISMATCH` | source-verified |
| Tender cleanout | prior different crop requires `tenderCleanoutVerified === true` (`:1237-1251`) | source-verified |
| Implement weight / tyre pressure | bounded 0..20,000 kg and 40..300 kPa (`:1290-1326`) | source-verified |
| Seedbed factor | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor` (`:52-123`) consumes depth, population, downforce with `saturation`, and same-year prepared seedbed; one caller `src/farmbench/engine/crop-completion.ts:1009-1029` passes `field.soil.saturation` | source-verified |
| Downforce factor | `#downForceEstablishmentFactor` (`:128-...`): 0.95 outside 40-150 psi, 0.93 heavy on saturated soil, 0.95 light in hard ground, floored 0.85 | source-verified |
| No separate seedbed tool | the only seedbed input is `plant_field` plus `applyFieldOperationCompletion` till passes | source-verified |
| Zoned setup fields | `createZonedPlantingWorkOrder` validates none of depth/downforce/plate/meter/tender/weight/tyre and persists none of them; only `populationFactor` is echoed as ignored (`:2196-2204`) - F-SP-03 | source-verified |
| Substring weakness | a fabricated token containing the crop id (e.g. `corn_whatever`) passes the whole-field plate/meter check (`:1202-1234`) - F-SP-03 | source-verified |

## Trace

`plant_field` -> whole-field or zoned builder -> argument validation (whole-field only) -> effectData -> scheduler bind -> `applyPlantCompletion` -> `plantingSeedbedFactor` with persisted saturation -> stand yield potential. The zoned path drops the setup arguments before effectData, so the establishment penalties never apply there.

## Verdict

Partially functional (source-verified). Depth/downforce/saturation settle on the whole-field path; the zoned path ignores the same inputs and the plate check is substring-only.
