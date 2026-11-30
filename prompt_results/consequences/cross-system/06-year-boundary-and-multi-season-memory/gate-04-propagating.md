# Gate 04 — Propagating

Gate 4 requires that legacy reaches next-year fields, herds, lots, buyers and payables through persisted ids.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Next stand | Seedbank and carryover reach next-year stand and grade | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Compaction grade | Carried compaction reaches trafficability, fuel and grade | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` |
| Perennial lot | Block care debt reaches fruit lot grade and harvest window | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Herd gate | Episode reaches next-year sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Rotation buyer | Rotation and lot memory reach plant-back and specialty gates | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` |
| Payable wall | Carried debt reaches next-year payable wall and credit | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Standing terms | Standing marks reach next-year price and capacity | `src/farmbench/engine/community.ts#communityStandingMultiplier` |
| Receivables | Due collections reach next-year cash | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` |
| Replacement gap | Replacement creates a new herd id; episode migration has no verified writer | MISSING — `herd-replacement episode migration writer` |
| NAV | All carryovers settle into shared NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partial

Evidence class: source-verified
