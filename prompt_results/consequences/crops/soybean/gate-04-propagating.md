# Gate 4 — Propagating (soybean)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation credit: `legumeNCreditForCrop` (`src/farmbench/engine/crop-zones.ts:1505`) banks the catalog legume credit on termination; `rotationQualityCreditEligibleSuccessor` (`src/farmbench/engine/crop-quality.ts:636`) and `refinedRotationQualityFactor` grant the +2% predecessor credit except to canola. The 40 lb/ac credit comes from `soybean.json` (`nitrogen_credit_lb_ac: 40`) and reaches the successor through the live zone/soil path, not a notice.
- Consecutive soybean raises host-group pathogen pressure through `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`), clamped 0.72–1.05.
- Weed seedbank (`advanceWeedSeedbank`) carries to the successor.
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`).
- Apiary: flowering spray hazard reaches hives via `beeHazardYieldFactor`; hives are a capacity path, not a separate enterprise.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
