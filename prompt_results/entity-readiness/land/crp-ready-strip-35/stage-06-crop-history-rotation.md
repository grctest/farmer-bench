# Stage 6 - Crop history and rotation memory

**Stage question:** Does four-season history persist on this strip and change the next crop?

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
| Bounded writer | `src/farmbench/engine/field-history.ts#withFieldHistory` | source-verified | confirmed |
| Sequence / years since | `#cropHistorySequence`, `#yearsSinceHistoryCrop` | source-verified | confirmed |
| Acceptance | `#rotationAcceptance` | source-verified | confirmed |
| Diversity | `#rotationDiversityIndex` | source-verified | confirmed |
| Quality | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified | confirmed |
| Intervals | `#ROTATION_INTERVAL_YEARS` | source-verified | confirmed |
| History in status | `get_field_status.fieldHistory` | source-verified | confirmed |

## Trace

Harvest → history row → next planting reads acceptance/quality → stand changes. CRP cover years leave history rows for the cover crop.
