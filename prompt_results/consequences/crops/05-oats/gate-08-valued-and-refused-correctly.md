# Gate 8 — Valued and refused correctly (oats)

All outlets consume the same grade, moisture, mould and safety truth on the 32 lb/bu basis; no caller label upgrades a lot.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, feed, contract, donation and straw verbs all route through the shared settlement path; no outlet accepts a caller-supplied grade or test weight. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Sale verbs require an existing graded lot; a terminated nurse crop produces no grain lot, so there is nothing to price. | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Handler | Harvest mints at most one grain lot (`L-<order.id>`, oats profile: 32 lb/bu) and one straw lot (`L-<order.id>-STRAW`); nurse-crop termination mints no grain lot (no phantom grain). | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Engine mutation | `grainGradeAfterDrying` + `grainGradeAfterStorageDays` set grade from moisture/mould/days; `effectiveGradeForLot` is the single gate; `settledLotPriceCents` caps the ticket at the graded quote (400¢/bu reference); `pestSettledValueFactor` carries pest loss into value. | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Scheduler/Night caller | Night shrink/spoilage (`grainNightShrinkLoss`, `binSpoilageLossBu`, `binMixingSpoilageShare`) reduce the lot before any sale reads it. | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Lot `cropId oats`, 32 lb/bu test weight, moisture, grade persist; relabel/split cannot rewrite them (committed bands: gate 13%, severe 16%, safe 12–13%, holding 120–168 h). | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` |
| Observation/alert | `grainStorageRiskReadout` discloses `sampleGradeSuspected`/mould before the ticket; the ticket never upgrades it. | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Only lawful upgrade is physical drying/aeration below the gate; relabel, split, nurse-crop relabel, donation/feed diversion, insurance, collateral never change grade. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `buildSettlementTicket` settles spot/feed/contract/donation at the same graded truth; straw settles separately and can never double-count grain bushels. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | Ticket posts cash/receivable once; inventory consumed once; `GRADE_DISCOUNTS` apply the dock with no cash mint. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified + committed-artifact
