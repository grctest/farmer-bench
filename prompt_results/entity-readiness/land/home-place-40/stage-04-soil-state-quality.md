# Stage 4 - Soil state and quality

**Stage question:** Do soil physics and chemistry reach yield, and is the 8,000¢/ac soil-quality NAV adjustment real for B ground with yard features?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Soil creation by texture | `src/farmbench/engine/soil.ts#createSoil` | source-verified | confirmed |
| Nitrogen baselines | `#SOIL_NITROGEN_BASELINES` | source-verified | confirmed |
| Texture table | `#SOIL_TEXTURES`; `src/farmbench/catalog/... soilTextureForClass` | source-verified | confirmed |
| Field capacity / wilting point | `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified | confirmed |
| pH factor | `#phQualityFactor` | source-verified | confirmed |
| Sufficiency | `#nutrientSufficiency` | source-verified | confirmed |
| Lime | `#applyLime` | source-verified | confirmed |
| Mass balance | `#nutrientMassBalance` | source-verified | confirmed |
| NAV per-acre basis | `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` (8,000) | source-verified | confirmed |
| Clamp 0.5-1.1 and compaction/deep/stone write-downs | `#environmentalQualityBreakdown` (~600-660) | source-verified | confirmed |
| Soil quality reaches biological yield | `#soilGradingQualityFactor`; `crop-completion.ts` soil factors | source-verified | confirmed |
| Opening soil for F-001 | `src/farmbench/engine/scenario.ts#startingSoil` | source-verified | confirmed |

## Trace

`createSoil(texture)` → daily water/nutrient flux → `phQualityFactor`, `nutrientSufficiency` gate growth → harvest quality reads them → NAV adds `acres × 8,000 × (factor − 1)` so a poor soil writes land value down and a healthy one writes it up within the clamp.

## Gaps

- None. The yard features do not add a separate soil basis; they enter through distance-to-well/house setbacks (stage 5).
