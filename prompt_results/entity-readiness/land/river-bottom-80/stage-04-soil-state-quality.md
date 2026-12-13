# Stage 4 - Soil state and quality

**Stage question:** Do soil physics and chemistry reach yield, and is the 8,000¢/ac soil-quality NAV adjustment live for A ground?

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
| Soil creation | `src/farmbench/engine/soil.ts#createSoil` | source-verified | confirmed |
| Nitrogen baselines | `#SOIL_NITROGEN_BASELINES` | source-verified | confirmed |
| Texture table | `#SOIL_TEXTURES` | source-verified | confirmed |
| Field capacity / wilting point | `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified | confirmed |
| pH factor | `#phQualityFactor` | source-verified | confirmed |
| Sufficiency | `#nutrientSufficiency` | source-verified | confirmed |
| Lime | `#applyLime` | source-verified | confirmed |
| Mass balance | `#nutrientMassBalance` | source-verified | confirmed |
| Soil-class multiplier | `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `#soilClassYieldMultiplier` (A row) | source-verified | confirmed |
| NAV per-acre basis + clamp | `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`, `#environmentalQualityBreakdown` | source-verified | confirmed |
| Acquired field soil | `buy_land`/`fieldForParcel` call `createSoil(soilTextureForClass(parcel.soil_class))` | source-verified | confirmed |

## Trace

Texture by class → soil properties → daily flux → quality factors → harvest settlement and NAV write-up/write-down.
