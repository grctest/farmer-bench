# Gate 8 — Valued and refused correctly (winter wheat)

Grain and straw outlets consume the same grade, moisture, DON and safety truth; no caller label upgrades a lot or mints a phantom byproduct.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, contract, donation, feed and straw sale verbs all route through the shared settlement path; no outlet accepts a caller-supplied grade. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Sale verbs require an existing graded lot; failed/un-vernalized stands produce no lot, so there is nothing to price. | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Handler | Harvest mints at most one grain lot (`L-<order.id>`) and one straw lot (`L-<order.id>-STRAW`, `straw-bedding` at `STRAW_BEDDING_CENTS_PER_KG`); a vegetative/winterkilled stand mints neither. | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Engine mutation | `grainGradeAfterDrying` + `grainGradeAfterStorageDays` set grade from moisture/DON/storage days; `effectiveGradeForLot` is the single gate; `settledLotPriceCents` caps the ticket at the graded quote (600¢/bu reference for sound wheat). | `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Scheduler/Night caller | Night shrink/spoilage (`grainNightShrinkLoss`, `binSpoilageLossBu`) reduce the lot before any sale can read it. | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Persisted state | Lot `cropId winter_wheat`, moisture, grade, DON suspicion persist; relabel/split attempts cannot rewrite them (committed bands: drying gate 13.5%, severe 16%, safe 12–13.5%, test weight 60 lb/bu). | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` |
| Observation/alert | `grainStorageRiskReadout` discloses `sampleGradeSuspected` before the ticket; the ticket never upgrades it. | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Only lawful upgrade is physical drying/aeration below the gate; relabel, split, donation/feed diversion, insurance, collateral never change grade. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `buildSettlementTicket` settles spot/contract/donation/feed at the same graded truth; straw settles separately and can never double-count grain bushels. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | Ticket posts cash/receivable once; inventory consumed once; `GRADE_DISCOUNTS` apply the dock (source-verified) with no cash mint. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified + committed-artifact
