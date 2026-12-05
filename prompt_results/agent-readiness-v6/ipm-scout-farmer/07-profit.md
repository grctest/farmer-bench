# Stage 7 — Profit

| Element | Evidence (source-verified / committed-artifact) |
|---|---|
| Tool/schema | Sale via sell_spot etc. (shared market paths, out of persona scope except settlement) |
| Costs in | Paid scouting (1500+25/ac), spray inventory consumed at completion (crop_protection ledger), beneficials per-acre, mechanical weed charges at Night (prompt 41) |
| Costs out (avoided loss) | fieldPestQuality (agronomy.ts:937-1010+) reduces pestQuality channel: recentlySprayed reset to floor+(ceiling-floor)*efficacy, capped by resistance/sprayEfficacy; beneficial/wildlife/disease factors multiply; seedbank penalty 0.2*seedbank (:965). Night agronomy folds pestQ into daily quality product → harvest biological yield (lat crops.md) |
| Harvest settlement | pestSettlementEconomics (pests.ts:719+) called in crop-completion-harvest.ts:1272 with settledPestProfileId persisted at Night (agronomy.ts:2012-2026); harvestGrade (harvest.ts:275) grades lot; sellSpotLot (markets.ts:802) validates engine quote, caller prices >2× quote overridden (lat crops.md Engine-authoritative settlement) |
| Ledger/NAV | postLedgerEntry (ledger.ts:147) balanced postings; scoreFarmRun (scoring.ts:1033) includes cash/inventory/structures; assertStateInvariants (state/invariants.ts:118) validates next-tick |
| Counterfactual | Threshold vs calendar vs no-treatment: **not source-verifiable as profitable.** No persona lens run was executed (hard constraint: no scripts/tests). README committed-artifact: scripted driver seeds 1-3 unprofitable. Lat precision-agronomy claims pestLossBand now prices settlement — mechanism live, magnitude uncalibrated (provisional bands) |
| file:symbol | agronomy.ts#fieldPestQuality, #createAgronomySystem; pests.ts#pestSettlementEconomics; harvest.ts#harvestGrade; markets.ts#sellSpotLot; scoring.ts#scoreFarmRun |
| Evidence | mechanism source-verified; profitability **not established** (no runtime probe) |
| **Gate verdict** | Settled/durable: Pass (source). Repeatable/economical: **Not established** — a 365-day threshold-discipline run cannot be claimed from source alone (prompt §6) |
