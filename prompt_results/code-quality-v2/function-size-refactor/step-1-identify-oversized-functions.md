# Step 1 — Identify oversized functions

The gate (`scripts/check-function-length.ts:5-29`) sets `MAX_FUNCTION_LINES = 800`, declares empty `EXCEPTIONS` and `FILE_EXCEPTIONS`, and measures `end - start + 1` from `node.getStart()` / `node.getEnd()` for function declarations, method declarations, function expressions and arrow functions. A faithful Node reimplementation with TypeScript 6.0.3 over 616 non-artifact `.ts` files found:

## 12 violations (source-verified)

| Lines | File : start line | Symbol |
|---:|---|---|
| 1193 | `engine/crop-completion.ts:1438` | `applyHarvestCompletion` |
| 1039 | `tools/registry/machinery.ts:2012` | `<anonymous>` (`hire_contractor` invoke) |
| 1022 | `tools/registry-work-order-activation.ts:129` | `activateOperationWorkOrder` |
| 950 | `tools/livestock/registry-livestock-sales.ts:356` | `sellLivestockProduct` |
| 885 | `engine/agronomy.ts:775` | `createAgronomySystem` |
| 878 | `engine/livestock-tick.ts:663` | `advanceHerdForTick` |
| 877 | `engine/agronomy.ts:781` | `<anonymous>` (inner system `run`) |
| 859 | `engine/bees.ts:849` | `createApiarySystem` |
| 846 | `engine/bees.ts:860` | `<anonymous>` (inner system `run`) |
| 846 | `tools/registry-work-order-planting.ts:494` | `createPlantingWorkOrder` |
| 828 | `engine/livestock-tick.ts:692` | `<anonymous>` (inner tick `run`) |
| 807 | `tools/livestock/registry-livestock.ts:842` | `collectLivestock` |

`OVER_800 = 12`; next below the cap are `runner/scripted.ts#runScriptedFarmYears` (796), `tools/registry/markets-specialty.ts` anonymous (767) and `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (763). Because the gate has no exception ratchet, any one of these violations makes `bun run function-size` — and therefore `bun run check` — fail.

## Prompt-named targets (do-not-refactor reference points)

`engine/tick.ts#runTick` 27 (:80), `engine/facade.ts#endPhase` 57 (:268), `engine/scoring.ts#scoreFarmRun` 43 (:968), `engine/observe.ts#buildObservation` 390 (:2280), `runner/dispatcher.ts#invokeTool` 23 (:832), `runner/dispatcher.ts#invokeToolCore` 663 (:915), `engine/systems.ts#createStandardSystems` 56 (:165). Only `invokeToolCore` is near the pressure zone; the rest are already small and own canonical ordering or dual-basis scoring.
