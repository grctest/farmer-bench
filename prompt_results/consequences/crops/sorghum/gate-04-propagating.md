# Gate 4 — Propagating (sorghum)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: sorghum is in the `sorghum_small_grain` host group (`src/farmbench/engine/crop-quality.ts:1658`), so pathogen pressure carries between sorghum and small grains through `refinedRotationQualityFactor`.
- Weed seedbank: `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts`) → `weedStageFromSeedbank` (`src/farmbench/engine/application-constraints.ts`).
- Shared header/machine: a wrong header is priced at 18% field loss + 5% dockage unless explicitly acknowledged (`HEADER_MISMATCH_LOSS_PCT`, `headerMismatchOutcome`, `src/farmbench/engine/harvest.ts`).
- Shared bin: `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`).
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
