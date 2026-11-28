# Stage 4 — Decision reach

Verifies advice becomes a feasible irrigation action with all gates.

| Claim | Evidence | Class |
|---|---|---|
| Live registration | `sensorIrrigationAdvice` → `schedule_irrigation` (`tools/registry/crop-animal-expansion.ts:285-320`) | source-verified |
| Actionable mm | `advisedMm = clamp(round(targetMm − observedMm), 0, MAX_ADVISED_IRRIGATION_MM=50)` (`sensor-irrigation.ts:81-88`) → `createIrrigateWorkOrder({mm: advisedMm})` | source-verified |
| Feasibility gates | `assertIrrigationOrderGates` applies `checkIrrigationFeasibility` codes (`NO_WATER_RIGHT`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`) | source-verified |
| No-advice path | `NO_IRRIGATION_NEEDED` when `advisedMm <= 0`, no work order | source-verified |
| Hidden moisture not leaked | advice returns noisy reading + multiplier + confidence only | source-verified |

**Trace:** `schedule_irrigation` → `sensorIrrigationAdvice` → work order → gates → Night `applyIrrigateCompletion` → settlement.
**Verdict:** PASS.
