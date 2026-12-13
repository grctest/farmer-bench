# Gate 2 - Immediate and stateful

The first effect must change persisted stand, field soil/water, pest/weed,
work-order or inventory/lot state.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant/harvest/spray/fertilize/terminate work orders |
| Registration/availability predicate | As gate 1 |
| Handler | `applyPlantCompletion`, `applyCropWorkOrderCompletion`, `applyHarvestCompletion` |
| Engine mutation | `createCropStand` writes stand with GDD target and valuation terms; daily `advanceCropStandTick` writes `gddAccrued`, `stage`, `qualityHistory`, `cumulativeQuality`, `biologicalYieldPerAcre`; harvest writes an inventory lot and field history; spray writes `weedSeedbank`/pressure; fertilizer writes soil pools |
| Scheduler/Night caller | `createAgronomySystem` (every phase; daily integral closes at Night) |
| Persisted state | Stand, soil, weed seedbank, field history, lot, ledger |
| Observation/alert | Field status explain block; spray/weed alerts; stage and moisture readouts |
| Recovery action | Replant, spray, fertilize, dry |
| Buyer/disposal gate | Not yet |
| Ledger/NAV settlement | Input costs at completion; lot book value at harvest |
| Exact source symbol | `src/farmbench/engine/phenology.ts#createCropStand`, `#advanceCropStandTick` (:618-...); `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion` |
| Evidence class | source-verified |

## Assessment

**Pass.** The first effect is always persisted stand/soil/lot state. A skipped harvest leaves the stand in place (stage mature, GDD above target) rather than deleting it, so the consequence is stateful.
