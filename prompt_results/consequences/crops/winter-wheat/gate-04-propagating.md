# Gate 4 — Propagating (winter_wheat)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: `winter_wheat` belongs to the `sorghum_small_grain` host group (`src/farmbench/engine/crop-quality.ts:1659`), so a preceding small grain raises pathogen pressure on it and vice versa through `refinedRotationQualityFactor` (`crop-quality.ts`).
- Weed seedbank carries through `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts`) and `weedStageFromSeedbank` (`src/farmbench/engine/application-constraints.ts`).
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) propagates heating to co-stored lots.
- Shared machines/crew: cross-year harvest work competes for combine and labour capacity.
- Straw buyer and grain buyer both price the same harvest truth; the straw lot is a byproduct with its own once-key (`src/farmbench/engine/market-sale-paths.ts#strawIncomeOnceKey`).
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
