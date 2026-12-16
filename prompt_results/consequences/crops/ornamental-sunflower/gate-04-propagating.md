# Gate 4 — Propagating (sunflower_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Rotation: `sunflower_flowers` is in the `sclerotinia` host group (`ROTATION_PATHOGEN_HOST_GROUPS`, `src/farmbench/engine/crop-quality.ts:1666`), sharing pressure with `sunflower`, `dry_bean` and `cut_flowers` through `refinedRotationQualityFactor` and `sclerotiniaTimingGrade` (2092).
- Shared cooler: occupancy is a capacity path; a full cooler forces a later lot into warm holding (`COOLER_FULL_CODE`, `src/farmbench/engine/infrastructure-assets.ts`).
- Hive: bloom spray hazard reaches the apiary through the bee-hazard path.
- Cutting crew: labour capacity shared across fields.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
