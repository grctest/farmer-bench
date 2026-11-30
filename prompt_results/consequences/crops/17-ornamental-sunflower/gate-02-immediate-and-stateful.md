# Gate 02 — Immediate and stateful (ornamental sunflower)

The first material effect of every trigger changes persisted stand, cut-counter, pollination/soil, inventory, grade/vase-life, demand-settlement, or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Skipping hive/water/N leaves stand flags consumed at harvest grading | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (cumulative quality minus stress, 4 pts per delayed day) |
| Registration/availability | Cut attempts outside window or past cut count rejected at completion | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`; `src/farmbench/engine/crop-zones.ts` `ZONE_NOT_MATURE` guard |
| Handler | Harvest completion mints integer-bunch lots with state-derived overlay | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `FL-<order>` lot, `FLOWER_SALE_UNIT` bunch |
| Engine mutation | Non-final cut increments `cutsThisYear` and resets stand; final cut clears stand and writes history | `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` |
| Scheduler/Night caller | Warm/dry hold decays the persisted snapshot the same night | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (12 C / 70% RH defaults plus penalties) |
| Persisted state | Moisture/test-weight nulls enforced so no grain alias persists | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` throws without the ornamental overlay |
| Observation/alert | Missing-cooler cut pauses the order with the stand intact, not a silent skip | `src/farmbench/engine/infrastructure-assets.ts#COOLING_REQUIRED_CODE`; `src/farmbench/engine/crop-completion.ts` paused-reason path |
| Recovery action | Paid hive, irrigation, N, and re-hold mutate soil/water/inventory state | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Buyer/disposal gate | First refused-grade sale attempt returns refusal, lot stays held | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` `QUALITY_REFUSED`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Ledger/NAV settlement | First cost/revenue posts to ledger and cash at once | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified.
