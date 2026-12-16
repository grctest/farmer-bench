# Stage 4 — Soil state and quality (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Soil creation | `createSoil(texture)` on field creation; `SOIL_TEXTURES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture` | Pass |
| Nutrient state | `SOIL_NITROGEN_BASELINES`, `nutrientSufficiency`, `nutrientMassBalance`, `applyLime`, `phQualityFactor` | Pass |
| Reaches yield | Agronomy reads nutrient and pH factors into stand growth | Pass |
| Soil-quality NAV | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, clamp 0.5–1.1, compaction/deep/stone write-downs | Pass |

Trace: `src/farmbench/engine/soil.ts`; `src/farmbench/engine/scoring.ts#computeNav`. No finding.
