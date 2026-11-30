# Gate 08 — Valued and refused correctly

Gate 8 requires that every spot, elevator, direct, specialty, processing, feed, and donation outlet consumes one grade/hold/unit truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Store/dry/cool/collect/harvest tools: grain store+dry, milk collect, egg collect, bale forage, harvest produce, flower cut, honey bottle, fish harvest | src/farmbench/tools/registry/storage.ts; src/farmbench/tools/livestock/registry-livestock.ts; src/farmbench/tools/registry/logistics.ts |
| Registration/availability predicate | Storage capacity/air gates, cooler capacity/cooling gates, bin-entry and work-order blocks | src/farmbench/engine/storage-logistics.ts#storageAirForDay; src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate; src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate |
| Handler | Drying, dairy, forage, postharvest, apiary, and market-channel handlers | src/farmbench/engine/drying.ts#dryGrainLot; src/farmbench/engine/dairy-operations.ts#dairyTankTick; src/farmbench/engine/forage.ts#baleForage |
| Engine mutation | Wet-hour/moisture/temperature/contamination/hold/grade stamping; nightly shrink/spoilage/quality drift | src/farmbench/engine/drying.ts#wetBinSpoilageBu; src/farmbench/engine/drying.ts#grainNightShrinkLoss; src/farmbench/engine/drying.ts#mycotoxinRiskIndex; src/farmbench/engine/crop-quality.ts#produceHoldingLoss |
| Scheduler/Night caller | Night systems advance grain shrink, produce holding, forage spoilage, honey storage, tank ticks | src/farmbench/engine/postharvest.ts#advancePostharvestNight; src/farmbench/engine/forage.ts#advanceForageNight; src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage; src/farmbench/engine/dairy-operations.ts#dairyTankTick |
| Persisted state | One lot truth: grade/moisture/temperature/hold/source ids across splits | src/farmbench/engine/state/storage-state.ts#InventoryLotState; src/farmbench/engine/state/herd-state.ts#HerdState |
| Observation/alert | Storage, cold-chain, produce, forage, and honey alerts with lot ids and deadlines | src/farmbench/engine/observe-alerts.ts#postharvestAlerts; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/dairy-operations.ts#tankDumpNotice |
| Recovery action | Paid drying, aeration, cooling/repair, cleaning, regrading, repackaging, disposal | src/farmbench/engine/drying.ts#dryGrainLot; src/farmbench/engine/drying.ts#aerateGrainLot; src/farmbench/engine/postharvest.ts#processHarvestLot |
| Buyer/disposal gate | Main outlets consume one truth; distressed value via failedLotPriceCents/gradeDiscountFromPriceCents; fish seam bounded | src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents |
| Ledger/NAV settlement | Lot removal, drying/energy bills, cash/receivables, NAV post once | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/drying.ts#storageValueCents |

Verdict: Partially functional

Evidence class: source-verified

## Notes

Source-only: no runtime probe. Wet/heat/contamination writers and buyer refusal gates are verified; fish-grade outlet coverage and honey-taint wording are recorded as gaps in findings.
