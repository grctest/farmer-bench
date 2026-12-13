# Stage 2 — Site and soil: best and worst ground

**Stage question:** Do soil class, pH, trafficability, compaction and stones reach the ornamental stand, and does the shared Sclerotinia seam penalise a susceptible successor?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Soil class multiplier at settlement | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` used by `src/farmbench/engine/crop-completion.ts` | source-verified | confirmed |
| pH quality | `src/farmbench/engine/soil.ts#phQualityFactor` | source-verified | confirmed |
| Trafficability | `#isTrafficable`, `#soilTrafficabilityReason` | source-verified | confirmed |
| Compaction / stone | `#compactionFactor`; `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` | source-verified | confirmed |
| Shared Sclerotinia host group | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`sunflower_flowers: 'sclerotinia'`) | source-verified | confirmed |
| Rotation interval row | `#ROTATION_INTERVAL_YEARS` (no `sunflower_flowers` key) | source-verified | **OS-08 (Low)** |
| Effect of the missing interval | `#rotationPathogenPressure` reads `interval * 2` seasons; interval defaults to 1 → only 2 seasons examined | source-verified | **OS-05 (Medium)** |
| Water stress enters flower grade | `evaluateFlowerQuality` (`waterStressPct`) | source-verified | confirmed |
| Hive-near-field option is advertised | `get_crop_guide` pollination fields (`observability.ts` ~1802-1810) | source-verified | confirmed |

## Trace

Soil state → trafficability gate → quality channels (pH, nutrients, water, physical) → cumulative quality → florist grade. Rotation memory reads the last `interval × 2` seasons against the Sclerotinia host group.

## Gaps

- OS-08/OS-05: no explicit interval for the ornamental, so shared Sclerotinia pressure is under-read (2 seasons, not 4).
