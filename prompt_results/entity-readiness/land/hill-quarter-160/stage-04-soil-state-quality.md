# Stage 4 - Soil state and quality

**Stage question:** Do soil physics and chemistry reach yield, and is the 8,000¢/ac NAV adjustment real for C ground?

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
| N baselines | `#SOIL_NITROGEN_BASELINES` | source-verified | confirmed |
| Textures | `#SOIL_TEXTURES` | source-verified | confirmed |
| FC / WP | `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified | confirmed |
| pH / sufficiency / lime / balance | `#phQualityFactor`, `#nutrientSufficiency`, `#applyLime`, `#nutrientMassBalance` | source-verified | confirmed |
| C-class yield multiplier | `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `#soilClassYieldMultiplier` | source-verified | confirmed |
| NAV basis and clamp | `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`, `#environmentalQualityBreakdown` | source-verified | confirmed |
| Compaction / deep / stone write-downs | same (~600-660) | source-verified | confirmed |
| Calibration provenance pending external review | `soil-grading.ts#soilClassYieldTableProvenance` | source-verified | confirmed (provisional) |

## Trace

C texture → soil properties → daily flux → quality factors → settlement and NAV write-down.
