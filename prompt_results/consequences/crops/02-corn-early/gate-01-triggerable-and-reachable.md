# Gate 1 - Triggerable and reachable

A public plant/harvest/spray/store order or Night path must reach each omission;
alias helpers alone do not count.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `create_work_order` (plant, spray, fertilize, harvest, haul, terminate), bin/storage tools, `sell_product`, `donate` |
| Registration/availability predicate | `corn_early` in `CROP_IDS`; field free; catalog crop row loaded by `findCropDefinition` |
| Handler | `applyCropWorkOrderCompletion` -> `applyPlantCompletion`/`applyHarvestCompletion`; `createHarvestWorkOrder` |
| Engine mutation | `CropStand` with `corn_early` GDD target 1,250 and the 195 bu/ac ceiling; soil/weed/seedbank; inventory lot |
| Scheduler/Night caller | `createAgronomySystem`; harvest completion |
| Persisted state | `fields[].cropStand`, soil, `fieldHistory`, `workOrders`, `inventory`, `ledger` |
| Observation/alert | Field status, planting deadlines, frost risk, spray windows, drydown, bin alerts |
| Recovery action | Replant, spray, fertilize, dry, terminate |
| Buyer/disposal sale gate | Spot/contract/IP/feed/donation |
| Ledger/NAV settlement | Inputs at completion; lot value at harvest; `computeNav` |
| Exact source symbol | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (:758); `src/farmbench/catalog/crops.ts#findCropDefinition`; `src/farmbench/tools/registry-work-order-planting.ts` |
| Evidence class | source-verified |

## Assessment

**Pass.** The hybrid is a first-class catalog crop: it plants in its own Apr 10-May
25 window, uses `CALIBRATED_PLANTING_WINDOWS.corn_early` (105-125) through
`calibratedPlantingCropForCrop`, advances on its own 1,250 GDD target and harvests
through the same work-order path. The catalog harvest window is advisory for it
(E-03), so the past-Oct-15 trigger is a warning, not a refusal.
