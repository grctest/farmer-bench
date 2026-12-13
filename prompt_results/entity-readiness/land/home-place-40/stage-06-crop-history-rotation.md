# Stage 6 - Crop history and rotation memory

**Stage question:** Does the last-four-season history persist and actually change the next crop, penalising repeated corn and crediting a legume/cover?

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
| Bounded history writer | `src/farmbench/engine/field-history.ts#withFieldHistory` (last 4 seasons) | source-verified | confirmed |
| Sequence reader | `#cropHistorySequence` | source-verified | confirmed |
| Years since crop | `#yearsSinceHistoryCrop` | source-verified | confirmed |
| Rotation acceptance pricing | `#rotationAcceptance` (0.12·gap, 0.04/yr capped 0.15, floor 0.7) | source-verified | confirmed |
| Diversity index | `#rotationDiversityIndex` | source-verified | confirmed |
| Planting rotation quality | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified | confirmed |
| Rotation intervals | `#ROTATION_INTERVAL_YEARS` | source-verified | confirmed |
| History published in status | `get_field_status.fieldHistory` (last 4) | source-verified | confirmed |
| History bounded in NAV/scoring | harvest summaries retain four years | source-verified | confirmed |

## Trace

Harvest completion → `withFieldHistory(field, cropId, yearIndex, yield)` → capped at four seasons → next planting reads `rotationAcceptance`/`refinedRotationQualityFactor` → quality and acceptance change the stand. Repeated corn on the home place is penalised; a preceding cover_mix/alfalfa/soybean earns the +2% quality credit and −0.05 weed pressure (cover-mix audit, stages 2-3).
