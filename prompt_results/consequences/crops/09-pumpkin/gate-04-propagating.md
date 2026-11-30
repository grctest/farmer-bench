# Gate 4 — Propagating (pumpkin)

Bloom spray, shared holding and shared hand-labour reach neighbours, hives, other lots, buyers and cash through actual callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Bloom-spray coupling | Spray efficacy/constraints path reaches bloom stands | src/farmbench/engine/agronomy-spray-efficacy.ts (source-verified) |
| Pollination dependence | Catalog flags `pollination_dependent`, strong effect | src/farmbench/catalog/data/crops/pumpkin.json (committed-artifact) |
| Neighbour disease path | Rotation/pathogen pressure shared across stands | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure (source-verified) |
| Shared-holding spread | Mixing spoilage reaches co-stored lots | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare (source-verified) |
| Stored-quality fan-out | AdvanceStoredCropQuality applies per lot in shared store | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Buyer-side spread | Rejected lot value reaches cash via settled price | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Contract fallback spread | Downgrade factor spreads refusal into fallback cash | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Labour contention | Crew/scheduler contention across hand-pick work | src/farmbench/engine/scheduler (source-verified, directory) |
| Cash spread | Ledger posts propagate to NAV | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Gap: hive-loss mutation | No pumpkin-specific pollination-deficit lot mutation found | MISSING — pollination-deficit grade mutation (source-verified absence) |

Verdict: **Partial pass** — holding/buyer/cash spread is live; a dedicated pollination-deficit mutation is a gap.
Evidence class: **source-verified**.
