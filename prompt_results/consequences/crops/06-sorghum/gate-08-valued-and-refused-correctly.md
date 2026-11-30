# Gate 8 — Valued and refused correctly (sorghum)

All outlets consume the same grade, moisture, frost and safety truth at 450¢/bu; no caller label upgrades a lot or reprices it as corn.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, contract, feed, donation verbs all route through the shared settlement path; no outlet accepts a caller-supplied grade, price, or crop label. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Sale verbs require an existing graded sorghum lot; immature/frost-killed stands produce no lot, so there is nothing to price. | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Handler | Harvest mints at most one grain lot (`L-<order.id>`); sorghum carries no `straw_yielding` flag, so no straw lot is expected and none can be claimed. | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Engine mutation | `grainGradeAfterDrying` + `grainGradeAfterStorageDays` set grade from moisture/frost/days on sorghum's own profile; `effectiveGradeForLot` is the single gate; `settledLotPriceCents` caps the ticket at the graded 450¢/bu quote; `headerMismatchOutcome` prices wrong-header loss + dockage instead of upgrading the lot. | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome` |
| Scheduler/Night caller | Night shrink/spoilage (`grainNightShrinkLoss`, `binSpoilageLossBu`, `binMixingSpoilageShare`) reduce the lot before any sale reads it. | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Lot `cropId sorghum`, moisture, frost/grade persist; relabel/split/as-corn pricing cannot rewrite them (committed bands: gate 14%, severe 18%, safe 13–13.5%, 56 lb/bu, 450¢/bu). | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` |
| Observation/alert | `grainStorageRiskReadout` discloses `sampleGradeSuspected`/frost before the ticket; the ticket never upgrades it. | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Only lawful upgrade is physical drying/aeration below the gate; relabel, split, as-corn pricing, donation/feed diversion, insurance, collateral never change grade. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `buildSettlementTicket` settles spot/contract/feed/donation at the same graded 450¢/bu truth; pricing a sorghum lot as corn (460¢/bu) is not a live path. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | Ticket posts cash/receivable once; inventory consumed once; `GRADE_DISCOUNTS` apply the dock with no cash mint. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified + committed-artifact
