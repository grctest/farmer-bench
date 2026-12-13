# Gate 2 - Immediate and stateful

The first effect must change persisted stand, field, pest/weed, work-order or lot
state.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant/harvest/spray/fertilize/terminate orders |
| Registration/availability predicate | As gate 1 |
| Handler | `applyPlantCompletion`, `applyCropWorkOrderCompletion`, `applyHarvestCompletion` |
| Engine mutation | Stand created with `gddTarget` 1,250 and yield potential from the 195 ceiling x variety 0.96; daily quality history; harvest lot; field history |
| Scheduler/Night caller | `createAgronomySystem` |
| Persisted state | Stand, soil, seedbank, history, lot, ledger |
| Observation/alert | Field status explain block; frost/spray/deadline alerts |
| Recovery action | Replant, spray, dry |
| Buyer/disposal gate | Not yet |
| Ledger/NAV settlement | Input costs; lot book value |
| Exact source symbol | `src/farmbench/engine/phenology.ts#createCropStand`, `#advanceCropStandTick`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (:758) |
| Evidence class | source-verified |

## Assessment

**Pass.** The shorter GDD schedule is a real persisted stand property (1,250 vs
1,425), so the frost-escape is stateful, not cosmetic.
