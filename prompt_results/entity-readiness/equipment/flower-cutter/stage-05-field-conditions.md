# Stage 5 - Best and worst field conditions

Verdict: **Pass** (source-verified) for the condition physics. The cutter has no onboard tank (catalog `fuel_capacity_l: null`), so it does not inherit the loader attachments' phantom-tank defect.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Mud 2.5x / frost 1.6x / forced 1.5x wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`; `src/farmbench/engine/machinery-system.ts#workWeatherContext` reads persisted soil water/temperature | source-verified | Pass |
| Cold-season 4x wear | `#COLD_WEAR_MULTIPLIER` in `createMachinerySystem` | source-verified | Pass |
| Grounding uses persisted condition | `#machineGrounded`, `#GROUNDED_CONDITION = 40`; grounded orders pause | source-verified | Pass |
| Rate scales with condition | `#machineWorkRateFactor` (0 below 40, 0.8-0.9 for 40-69, 1 at 70+) | source-verified | Pass |
| Trafficability at traffic/order gates | `soilTrafficabilityReason` in the Night wear pass; `trafficOverride` is a priced forced path | source-verified | Pass |
| Bloom stage, forecast, cooler reach observation | cooler and bloom data appear through `buildObservation`/flower alerts (`src/farmbench/engine/observe-alerts.ts` flower cooler rows) and the crop guide; forecast via `weatherForField` | source-verified | Pass |
| No phantom fuel tank | `src/farmbench/tools/registry/machinery.ts#catalogFuelStamp` reads the null capacity -> no tank stamp; mower is not a loader | source-verified | Pass |
| Rain on open blooms is consequential | flower quality/cut windows in `src/farmbench/engine/flower-quality.ts`, `flower-contract.ts` and crop-quality weather sensitivities | source-verified | Pass |

## Trace

Order progress -> `workWeatherContext` -> `applyMachineWear` -> `withRecomputedResale` -> grounded/paused -> observation alerts. Weather comes from `src/farmbench/engine/weather.ts#weatherForField`, not from a caller.

## Gaps

None at this stage.
