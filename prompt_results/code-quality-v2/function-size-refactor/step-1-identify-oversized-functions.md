# Step 1 — Identify oversized functions

`scripts/check-function-length.ts:5` sets `MAX_FUNCTION_LINES = 800`; exception maps at `:6` and `:9` are empty; length is `end - start + 1` (`:27-29`). A faithful Node reimplementation over 618 `src/**/*.ts` files reports **12 violations** [runtime-probed (reimplementation)]:

| # | File : symbol | Lines | Start line |
|---|---|---|---|
| 1 | `engine/crop-completion.ts#applyHarvestCompletion` | 1193 | 1438 |
| 2 | `tools/registry/machinery.ts` `<anonymous>` (`hire_contractor` invoke) | 1072 | 2024 |
| 3 | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | 1022 | 129 |
| 4 | `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | 950 | 356 |
| 5 | `engine/agronomy.ts#createAgronomySystem` | 885 | 775 |
| 6 | `engine/livestock-tick.ts#advanceHerdForTick` | 878 | 663 |
| 7 | `engine/agronomy.ts` `<anonymous>` (inner run) | 877 | 781 |
| 8 | `engine/bees.ts#createApiarySystem` | 859 | 849 |
| 9 | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | 848 | 494 |
| 10 | `engine/bees.ts` `<anonymous>` (inner run) | 846 | 860 |
| 11 | `engine/livestock-tick.ts` `<anonymous>` (inner run) | 828 | 692 |
| 12 | `tools/livestock/registry-livestock.ts#collectLivestock` | 807 | 842 |

## Previously reported, now fixed

None. The same 12 offenders remain (two grew: machinery anonymous 1039→1072, planting 846→848). [source-verified / runtime-probed]

Prompt-named anchors are small and stay out of scope: `runTick` 27, `endPhase` 57, `scoreFarmRun` 43, `invokeTool` 23, `createStandardSystems` 56 lines. [runtime-probed]
