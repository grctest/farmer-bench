# Stage 4 — Soil state and quality (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `createSoil`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `SOIL_NITROGEN_BASELINES`, `nutrientSufficiency`, `nutrientMassBalance`, `applyLime`, `phQualityFactor` all feed agronomic growth.
- Soil-quality NAV: `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, clamp 0.5–1.1, with compaction/deep/stone write-downs.
- Trace: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/scoring.ts#computeNav`.
