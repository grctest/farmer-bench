# Gate 4 — Propagating (alfalfa)

Verdict: **Pass (source-derived; not re-probed).**

- Follower field: the +2% rotation quality credit reaches the successor through `rotationQualityCreditEligibleSuccessor` (`src/farmbench/engine/crop-quality.ts:636`) and `refinedRotationQualityFactor`.
- Shared hay storage: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) prices a wet bale damaging its neighbours; combustion risk escalates.
- Weed seedbank (`advanceWeedSeedbank`, `src/farmbench/engine/soil.ts`) carries to successors.
- Shared machines/crew: the forage cutter and crew are capacity-bound.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
