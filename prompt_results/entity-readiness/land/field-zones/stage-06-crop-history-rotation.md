# Stage 6 - Crop history and rotation memory

**Stage question:** Do field and zone histories persist across seasons, merge correctly, and actually change the next zoned crop?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Field history is bounded to four seasons, one row per crop-year | `src/farmbench/engine/field-history.ts#withFieldHistory` (27-49) | source-verified | confirmed |
| Rotation acceptance: 0.12 interval share, 0.04/consecutive capped 0.15, floor 0.7 | `#rotationAcceptance` (154-215) | source-verified | confirmed |
| Sequence/years-since helpers and diversity index | `#cropHistorySequence` (108), `#yearsSinceHistoryCrop` (116), `#rotationDiversityIndex` (218-229) | source-verified | confirmed |
| Zone histories are keyed `fieldId:zoneId`, capped at four, merged into the field series | `#zoneHistoryKey`, `#withFieldZoneHistories` (604-645), `#mergeFieldZoneHistoriesToField` | source-verified | confirmed |
| Harvest mirrors zone contributions into `field.zoneHistories` | `src/farmbench/engine/crop-zone-commit.ts#mirrorHarvestZoneHistories` (238-252) | source-verified | confirmed |
| Per-zone rotation penalty feeds live management quality | `src/farmbench/engine/agronomy.ts` (1992-2005); `#zonedRotationPenaltyFactor` | source-verified | confirmed |
| Repeated corn on a zone is penalised by consecutive-season penalty; legume predecessor gives 1.02 quality plus a real N credit | `#rotationAcceptance` (185-197); `#legumePredecessorQualityCredit` (75-88); `src/farmbench/engine/crop-completion-harvest.ts` (617-640) | source-verified | confirmed |
| Interval table is per crop | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (1643-1658) | source-verified | confirmed |
| `plantingRotationQuality` is test-only; the live path uses `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` | `#plantingRotationQuality` (660-679); `agronomy.ts` (1992-2005) | source-verified | **FZ-05** |

## Trace

Zone harvest → `appendZoneHistory` on each zone → `mirrorHarvestZoneHistories` → `withFieldZoneHistories` → `fieldHistory` merge → next planting's `zonedRotationPenaltyFactor` → management quality. Legume harvest also banks N into the zone/field soil.

## Gaps

- **FZ-05:** the exported planting-quality helper is not the live authority.
