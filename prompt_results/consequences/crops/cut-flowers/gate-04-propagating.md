# Gate 4 — Propagating (cut_flowers)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Rotation: `cut_flowers` is in the `sclerotinia` host group (`ROTATION_PATHOGEN_HOST_GROUPS`, `src/farmbench/engine/crop-quality.ts:1669`), sharing pressure with `sunflower`, `dry_bean` and `sunflower_flowers` through `refinedRotationQualityFactor` and `sclerotiniaTimingGrade` (2092).
- Shared cooler: cooler occupancy is a capacity path; a full cooler forces `COOLER_FULL_CODE` and a later lot into warm holding, affecting other lots sharing the structure.
- Hive: bloom spray hazard reaches the apiary through the bee-hazard path.
- Cutting crew: labour capacity is shared across fields.
- Adjacency alone spreads nothing (`OFF_FARM_SPREAD_SCOPE`).

Evidence: source-verified.
