# Stage 2 — Site and soil: best and worst ground

**Stage question:** Do soil physics, trafficability, compaction, stone and rotation memory actually reach a cover-mix decision, and is the rotation interval 0 with a real +2% quality / −0.05 weed carry to the following crop?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass (generic soil path) | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Soil class yield multiplier is read at settlement | `src/farmbench/engine/crop-completion.ts` ~807-808 → `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` / `#SOIL_CLASS_YIELD_MULT` | source-verified | confirmed |
| pH quality factor | `src/farmbench/engine/soil.ts#phQualityFactor` | source-verified | confirmed |
| Trafficability gate and reason | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; consumed in `src/farmbench/engine/agronomy.ts` (~1440) | source-verified | confirmed |
| Compaction factor | `src/farmbench/engine/soil.ts#compactionFactor` | source-verified | confirmed |
| Stone quality factor | `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` | source-verified | confirmed |
| Rotation interval 0 for cover_mix | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (line 1658) | source-verified | confirmed |
| +2% legume-predecessor quality credit | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (line 666) | source-verified | confirmed |
| −0.05 weed pressure after a legume cover | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (line 1727) | source-verified | confirmed |
| Weed seedbank suppression at termination is 0.85 flat | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (`weedSeedbank … * 0.85`) | source-verified | confirmed |
| Residue-fate-aware suppression helper exists but no caller threads fate | `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`, `#residueFateWeedSeedbankFactor` (doc says ADVISORY until a termination caller supplies fate) | source-verified | **partial** |
| Cover stand suppresses seedbank while growing | `src/farmbench/engine/agronomy.ts` ~1455-1465 (`coverCrop: cropId === 'cover_mix' \|\| 'alfalfa'`) | source-verified | confirmed |
| Fields needing cover are visible (compaction, stone, pH, trafficability) | `get_field_status` via `src/farmbench/tools/registry/observability.ts` | source-verified | confirmed |

## Trace

`createSoil` seeds texture properties → `updateSoilWithFlux` moves water/nutrients each tick → `isTrafficable`/`soilTrafficabilityReason` gate field work in the agronomy pass → `phQualityFactor`, `compactionFactor`, `stoneQualityFactor` and `soilClassYieldMultiplier` fold into stand quality/yield terms. Rotation memory: `withFieldHistory` writes the cover_mix row; `refinedRotationQualityFactor` gives the successor ×1.02 (line 666) and `rotationWeedPressure` gives −0.05 (line 1727); `ROTATION_INTERVAL_YEARS.cover_mix = 0` removes any mandatory gap.

The worst ground (waterlogged, crusted, compacted, acidic) is priced through the same shared factors as any crop; there is no cover-specific soil gate, which is correct for a crop that wants the ground other crops cannot use.

## Gaps

- The +2% quality credit and −0.05 weed benefit are keyed to the history row's `cropId`, i.e. a flat flag, not to the biomass actually grown. A stand terminated at emergence earns the same successor credit as a full stand (CM-11, Medium). The residue-fate-aware helpers that would make it biomass/residue-attributable exist but are unwired (CM-12, Medium).
- No runtime probe.
