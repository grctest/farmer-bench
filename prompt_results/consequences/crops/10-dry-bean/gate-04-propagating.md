# Gate 4 — Propagating (dry bean)

Sclerotinia, wet lots and rejected grades reach rotation successors, shared bins, buyers and cash through actual callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Rotation pressure | Pathogen pressure from field history | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure (source-verified) |
| Sclerotinia pressure | Named disease-pressure helper | src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure (source-verified) |
| Timing-grade fan-out | Timing grade enters completion + quality paths | src/farmbench/engine/crop-completion-harvest.ts (source-verified, calls `sclerotiniaTimingGrade`) |
| Shared-bin spread | Mixing spoilage taints co-stored lots | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare (source-verified) |
| Bin spoilage spread | Spoilage bushels accrue per bin | src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu (source-verified) |
| Heating spread | Hot-bin risk flags shared storage | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| Buyer spread | Rejected grade reaches cash via settled price | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Fallback spread | Contract fallback factor into cash | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Cash spread | Ledger → NAV propagation | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Sunflower predecessor | Shared Sclerotinia host group in rotation | src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS (source-verified) |

Verdict: **Pass** — rotation, bin and buyer spread paths are live.
Evidence class: **source-verified**.
