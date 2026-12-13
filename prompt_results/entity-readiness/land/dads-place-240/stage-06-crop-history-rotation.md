# Stage 6 - Crop history and rotation memory

**Stage question:** Do field history (last four seasons), rotation acceptance, diversity, planting quality and the published intervals persist across seasons and actually change the next crop on `dads_place_240`?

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
| History is bounded to four seasons, one row per crop-year | `src/farmbench/engine/field-history.ts#withFieldHistory` (27-49); `#withFieldHistoryOncePerCropYear` (98-105) | source-verified | confirmed |
| Sequence and years-since helpers | `#cropHistorySequence` (108-112), `#yearsSinceHistoryCrop` (116-132) | source-verified | confirmed |
| Acceptance never refuses ordinary planting but returns a penalty: 0.12 interval share, 0.04/consecutive capped 0.15, floor 0.7 | `#rotationAcceptance` (154-215) | source-verified | confirmed |
| Strict policy turns reasons into a non-destructive `ROTATION_REJECTED` with an enabling tool | `#rotationAcceptance` (206-214) | source-verified | confirmed |
| Diversity index is 0 for monoculture, 1 for all distinct, undefined for empty history | `#rotationDiversityIndex` (218-229) | source-verified | confirmed |
| Per-crop minimum intervals are published | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (1643-1658) | source-verified | confirmed |
| The planting tool surfaces a short-interval warning with inoculum, and never blocks | `src/farmbench/tools/registry-work-order-planting.ts` (290-334) | source-verified | confirmed |
| Rotation penalty reaches live management quality through the zoned store | `src/farmbench/engine/agronomy.ts` (1992-2005); `#zonedRotationPenaltyFactor`, `#refinedRotationQualityFactor` (`crop-quality.ts:640`) | source-verified | confirmed |
| Legume predecessor gives a 1.02 quality credit and harvest banks a real N credit | `#legumePredecessorQualityCredit` (75-88); `src/farmbench/engine/crop-completion-harvest.ts` (617-640) | source-verified | confirmed |
| Zone histories merge into field history and stay year-keyed | `#zoneHistoryKey`, `#withFieldZoneHistories` (425-455), `#mergeFieldZoneHistoriesToField` | source-verified | confirmed |
| `plantingRotationQuality` / `withPlantingHistoryQuality` have only test callers; the live path uses `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` | `#plantingRotationQuality` (660-679), `#withPlantingHistoryQuality` (685-701); production callers: `agronomy.ts` (1992-2005) | source-verified | **DP-07** |

## Trace

Plant dads F-00x with corn → `withFieldHistory` appends `{corn, year}` → next season `yearsSinceHistoryCrop(corn)` = 1 (interval 1, no interval penalty) but a second consecutive corn season adds 0.04 → management quality × 0.96; a soybean predecessor instead gives × 1.02 quality and a banked legume N credit at harvest. Zone series are keyed `fieldId:zoneId` and merged into the field series.

## Gaps

- **DP-07 (Low):** two exported "planting quality" helpers are test-only; documentation should name the live authorities.
