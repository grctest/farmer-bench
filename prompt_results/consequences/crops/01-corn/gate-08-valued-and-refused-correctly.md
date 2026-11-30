# Gate 8 — Valued and refused correctly (corn)

Every corn sale/donation/feed/outlet consumes the same persisted grade, moisture, mycotoxin and safety truth; no caller label upgrades a lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_spot`, `settle_elevator`, contract and donation/feed paths publish schemas. `sell_product` refuses a bushel-only crop lot with a unit-aware redirect to `sell_spot`/`settle_elevator`, so a crop cannot be sold through a livestock alias. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` |
| Registration/availability predicate | Sale tools are registered in markets/logistics/market-channels groups and gated by lot presence and buyer standing. | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Handler | `sellSpotLot` obtains an authoritative quote and re-prices a suspect lot to the sample-grade quote even if the caller supplies a higher price. | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/markets.ts#spotQuoteForLot` |
| Engine mutation | `effectiveGradeForLot` is the single sale-grade gate, finding a grain-handling profile by `crop_id === lot.productId` and grading `sample` at mycotoxin index ≥50; `settledLotPriceCents` sets price from graded market quote and caps lot basis at that quote, ignoring caller-set price keys. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Scheduler/Night caller | Night limit-order fills call the same `effectiveGradeForLot`; `advanceStoredCropQuality` regrades lots in place, so stale output cannot regain a premium grade. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Lot `grade`, `moisturePct`, `wetHoldingHours`, `grainTemperatureC`, `donRiskPct` and counterparty standing are persisted and consumed at sale. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Observation/alert | `grainStorageRiskReadout` publishes `sampleGradeSuspected` and status before sale. | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Drying/aeration via `estimateDrying` and `aerationEquilibriumMoisturePct` can lower the index, but only through state-changing paid actions. | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` |
| Buyer/disposal gate | `GRADE_DISCOUNTS['sample'] = 0.15`; severe moisture gate 22% and safe storage 13–15% are committed-artifact thresholds; elevator settlement ignores caller price/basis/premium keys. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/catalog/data/grain-handling.json`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `sellSpotLot` consumes inventory once, posts cash/receivables, and applies grade-adjusted price; `assertStateInvariants` checks non-negative integer quantities. | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Bypass attempts assessed: caller-supplied price is rejected/capped at the authoritative quote for a sample lot; relabeling cannot change persisted `grade`; lot splitting preserves the same grade/moisture fields; donation/feed routes consume the same lot truth. No laundering seam found for `corn`.

Verdict: Fully functional
Evidence class: source-verified + committed-artifact
