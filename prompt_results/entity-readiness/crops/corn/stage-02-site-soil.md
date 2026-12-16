# Stage 2 - Site and soil: best and worst ground

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | field status and soil report tools |
| Reachable | pass | trafficability, pH, compaction and stone are persisted field/soil state |
| Executed | pass | agronomy tick reads soil water and nutrient state each phase |
| Effective | pass | class multiplier, pH factor, compaction and stone reach yield |
| Observable | pass | `get_field_status` publishes stress and limiter reasons |
| Settled | pass | soil quality folds into harvest and NAV |
| Repeatable | pass | history/rotation persists across seasons |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil-class ceiling is fixed per class | `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT` | source-verified |
| pH sufficiency priced separately | `src/farmbench/engine/soil.ts#phQualityFactor` | source-verified |
| Trafficability gates fieldwork | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified |
| Corn is mulch-bonus eligible | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` | source-verified |
| Continuous-corn penalty 5/10/15% | `src/farmbench/engine/yield.ts#continuousCornYieldFactor` | source-verified |
| Legume predecessor credit | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified |

## Findings

None open at this stage beyond the shared provenance note CR-01.
