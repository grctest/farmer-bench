# Stage 6 - Crop history and rotation memory

**Stage question:** Does four-season history persist on this parcel and actually change the next crop?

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
| Sequence | `#cropHistorySequence` | source-verified | confirmed |
| Years since crop | `#yearsSinceHistoryCrop` | source-verified | confirmed |
| Acceptance pricing | `#rotationAcceptance` | source-verified | confirmed |
| Diversity index | `#rotationDiversityIndex` | source-verified | confirmed |
| Planting rotation quality | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified | confirmed |
| Intervals | `#ROTATION_INTERVAL_YEARS` | source-verified | confirmed |
| History in status | `get_field_status.fieldHistory` | source-verified | confirmed |
| Zoned rotation penalty | `field-history.ts#zonedRotationPenaltyFactor` | source-verified | confirmed |

## Trace

Harvest writes a history row (max four) → next planting reads acceptance and quality → penalties/credits change the stand.
