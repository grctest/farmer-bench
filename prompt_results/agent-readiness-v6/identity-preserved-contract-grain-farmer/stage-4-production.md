# Stage 4 - Production

Verdict: **Fully functional**.

Goal: plant with `contractId`, real `seedLotId`, machine and operator; staged N; protein timing guidance; spray and sprayer hygiene; queued versus bound seed consumption; completion; label gates; cleanout evidence.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Planting | `plant_field` (`src/farmbench/tools/registry/field-work.ts`), `'*'` phase; `createPlantingWorkOrder` requires real seed lot | source-verified |
| Seed draw | `requireSeedInventoryForPlantOrder` (`input-market.ts`) - seed consumed when the order binds, not merely queued | source-verified |
| Protein | `barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts`) = 9.5 + (N-60)*0.022, top-dress 1.6 / side-dress 1.2 | source-verified |
| Malting quality | `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts`) - 9-12.5% acceptance band | source-verified |
| N guidance | `get_malting_n_guidance` tool over the MRTN band | source-verified |
| Spray | `spray_field` -> `createSprayWorkOrder` (label, changeover); `manage_sprayer` (`src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`) for register/clean/status | source-verified |
| Completion | `applyCropWorkOrderCompletion` / `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts`) | source-verified |
| Cleanout evidence | cleanout hours from `cleanoutHoursRequired` (2 h/machine + 1/bin), consumed by the contract gate | source-verified |
| Refusals | no-till conflict, PHI/REI, duplicate spray, insufficient seed | source-verified |

## Gate Results

All applicable gates pass: one work-order table, state-derived protein inputs, label truth, and cleanout hours that are not self-certified.

No findings at this stage.
