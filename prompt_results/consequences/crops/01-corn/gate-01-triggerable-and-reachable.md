# Gate 1 - Triggerable and reachable

A public plant/harvest/spray/store work order or Night path must reach each
omission, delay, weather exposure and failure for `corn`; helpers alone do not count.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `create_work_order` (plant, spray, fertilize, harvest, haul, terminate), `manage_livestock` (feed), `manage_harvest`, `send_to_storage`/bin tools, `sell_product`, `donate` |
| Registration/availability predicate | Field with no conflicting stand; catalog crop `corn`; work-order type supported; harvest requires mature stand on the field |
| Handler | `applyCropWorkOrderCompletion` -> `applyPlantCompletion` / spray / fertilize / `applyHarvestCompletion`; `createHarvestWorkOrder`; `createZonedHarvestWorkOrder` |
| Engine mutation | `CropStand` (gddAccrued, stage, qualityHistory, dailyQuality, cumulativeQuality, yieldPotentialPerAcre), soil pools, `weedSeedbank`, work orders, inventory lots |
| Scheduler/Night caller | `createAgronomySystem` -> `advanceCropStandTick` per phase; harvest completion on the work-order path |
| Persisted state | `fields[].cropStand`, `fields[].soil`, `weedSeedbank`, `fieldHistory`, `workOrders`, `inventory`, `ledger` |
| Observation/alert | `get_field_status`, planting-window deadlines, frost risk, spray windows, drydown/explain block, bin alerts |
| Recovery action | Replant, spray, fertilizer, drying/aeration, terminate |
| Buyer/disposal sale gate | Spot/contract/IP/feed/donation outlets |
| Ledger/NAV settlement | Seed/fuel/spray postings at completion; inventory value at harvest; `computeNav` crop values |
| Exact source symbol | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (:1681), `#applyPlantCompletion` (:758); `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/tools/registry-work-order-harvest.ts` |
| Evidence class | source-verified |

## Assessment

**Pass.** Planting, stand advancement, frost-gated planting (`plantingFrostAssessment` ->
`plantingFrostStandFails`), harvest, spray, fertilize and termination are all public
work-order paths. The catalog harvest window is *not* enforced for corn (C-02), so
the "past window" trigger is reachable only as an advisory warning, not a refusal.
