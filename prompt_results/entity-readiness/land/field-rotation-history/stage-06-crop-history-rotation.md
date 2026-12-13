# Stage 6 - Crop history and rotation memory

**Stage question:** Do the history readers, rotation acceptance, diversity index, planting quality and interval table persist and actually change the next crop, with repeated corn penalised and a legume credited?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (penalty duplicated - FH-01) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Acceptance: 0.12 interval share, 0.04/consecutive capped 0.15, floor 0.7 | `src/farmbench/engine/field-history.ts#rotationAcceptance` (154-215) | source-verified | confirmed |
| Diversity index 0 monoculture, 1 all-distinct, undefined empty | `#rotationDiversityIndex` (218-229) | source-verified | confirmed |
| Per-crop intervals | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (1643-1658) | source-verified | confirmed |
| Zoned rotation penalty feeds live management quality | `src/farmbench/engine/agronomy.ts` (1992-2005); `field-history.ts#zonedRotationPenaltyFactor` (~558-580) | source-verified | confirmed |
| Refined rotation quality also feeds the same management-quality product | `agronomy.ts` (1992-2005); `crop-quality.ts#refinedRotationQualityFactor` (640-679) | source-verified | **FH-01** |
| Both authorities penalise the same consecutive-crop history (refined 0.03/season floor 0.86; zoned 0.04/season floor 0.7), multiplied together | `refinedRotationQualityFactor` (650-656); `rotationAcceptance` (185-204) | source-verified arithmetic | **FH-01** |
| Legume predecessor gives +2% quality and banks real N at harvest | `field-history.ts#legumePredecessorQualityCredit` (75-88); `crop-completion-harvest.ts` (617-640) | source-verified | confirmed |
| `plantingRotationQuality` is test-only | `#plantingRotationQuality` (660-679), `#withPlantingHistoryQuality` (685-701) | source-verified | **FH-03** |

## Trace

Harvest writes history → next season `refinedRotationQualityFactor(fieldHistory, crop)` × `zonedRotationPenaltyFactor(field, crop)` multiply into managementQuality → yield; legume predecessor also adds +2% and N. A second consecutive corn season therefore pays 0.94 (refined) × 0.96 (zoned) ≈ 0.902 rather than the published 0.96.

## Gaps

- **FH-01:** the consecutive penalty is counted twice.
- **FH-03:** the planting-quality helper is not live.
