# Stage 3: Seedbed and downforce — seedbed-plant-population-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`plant_field` arguments `planterDepthIn`/`planterDepth`, `downForcePsi`/`down_force_psi`/`downForce`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg` and `tyrePressureKpa`; `plantingSeedbedFactor` consumes depth, population, downforce and saturation; plate/meter mismatches traced beyond warnings; no separate public seedbed-preparation tool.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_field` (`*`); no standalone seedbed-preparation entry exists | source-verified |
| Provider schema / fallback / aliases | Closed schema admits all named setup keys and snake_case variants | source-verified |
| Dispatcher validation | Depth `(0,10]`, downforce >0, weight `0..20000` kg, tyre pressure `40..300` kPa validated in the handler | source-verified |
| Handler | `createPlantingWorkOrder` stages setup values into `effectData`: `planterDepthIn`, `targetPopulationPerAcre`, `downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId` | source-verified |
| Engine mutation | `plantingSeedbedFactor` multiplies `planterDepthFactor`, `populationYieldFactor` and `downForceEstablishmentFactor`; `plateMeterEstablishmentFactor` prices wrong plates/meters (0.7/0.9) and `tenderCleanoutVerified === false` prices 0.97 | source-verified |
| Scheduler / Night caller | `applyCropWorkOrderCompletion` applies the factors once at stand creation | source-verified |
| Persisted state / invariants | Factors feed `annualYieldPotentialPerAcre` and `createCropStand`; no separate seedbed state object | source-verified |
| Observation / alert | Mismatches are warned at booking and priced at completion; no post-plant dig-check read tool reports realised setup | source-verified |
| Ledger / NAV / scoring | No separate seedbed cost; effects change yield and therefore sale/NAV | source-verified |

## Positive path

Correct depth, population and downforce on a moist-but-not-saturated seedbed leave the seedbed factor at 1; a wrong plate is warned and docks emergence by 0.7 at settlement.

## Negative / guard path

Out-of-band depth/downforce/weight/pressure is rejected. The wet-soil limb of `downForceEstablishmentFactor` (`saturation > 0.85`) is unreachable because the caller passes static texture saturation (M-57-1); a heavy downforce on a genuinely wet seedbed is not docked.

## Exact source citations

- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion#plateMeterEstablishmentFactor
- src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor
- src/farmbench/engine/timing-curves.ts#planterDepthFactor
- src/farmbench/engine/soil.ts#SoilState#createSoil#waterFilledPoreSpace

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-57-1 (Medium)** — static saturation makes the wet-downforce penalty unreachable.
