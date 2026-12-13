# Stage 2 — Site and soil: best and worst ground

**Stage question:** Do soil class, pH, trafficability, compaction and stone reach a cut-flower decision, and does rotation memory price a susceptible predecessor?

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
| Soil class multiplier reaches flower settlement | `src/farmbench/engine/crop-completion.ts` imports `soilClassYieldMultiplier`; `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` | source-verified | confirmed |
| pH quality factor | `src/farmbench/engine/soil.ts#phQualityFactor` | source-verified | confirmed |
| Trafficability gate and reason | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified | confirmed |
| Compaction and stone factors | `src/farmbench/engine/soil.ts#compactionFactor`; `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` | source-verified | confirmed |
| Water stress enters flower grade | `evaluateFlowerQuality` receives `waterStressPct` from stand ET deficit (`src/farmbench/engine/crop-quality.ts`) | source-verified | confirmed |
| Sclerotinia host group shared with sunflower/dry bean | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`cut_flowers: 'sclerotinia'`) | source-verified | confirmed |
| Rotation interval row for cut_flowers | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (no `cut_flowers` key) | source-verified | **CF-07 (Low)** |
| Fallback interval | `#rotationPathogenPressure` (`ROTATION_INTERVAL_YEARS[cropId] ?? 1`) | source-verified | confirmed |
| Disease pressure from sclerotinia is visible | `get_field_status.sclerotiniaDiseasePressure` | source-verified | confirmed |

## Trace

Field soil state → `isTrafficable` gates planting/cutting work → `phQualityFactor`, compaction and stone fold into stand quality → `evaluateFlowerQuality` combines cumulative quality, infection pressure, hail, frost, water stress and delay into the florist grade → `rotationPathogenPressure` reads the shared Sclerotinia host group and prices a tight rotation.

## Gaps

- CF-07: no explicit rotation interval for cut_flowers; the default of 1 year is applied silently (Low).
