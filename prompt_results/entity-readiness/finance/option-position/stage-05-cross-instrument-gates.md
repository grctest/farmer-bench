# Stage 5 - Cross-instrument gates

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Lien sale guard | `src/farmbench/engine/lender.ts#lienSaleGuard` at pledged-asset sale outlets; option margin is not a pledged asset | source-verified |
| Covenant day/thresholds | `#COVENANT_CHECK_DAY = 306`; 500,000c / 0.6 / 1.2 / 200,000c | source-verified |
| Covenant consequences | `#covenantRemedy` waiver fee, cure-by, spread step-up | source-verified |
| Insurance-maintained requirement | package documents and policy deadlines via `#checkLenderCovenants` | source-verified |
| Margin collateral in NAV | `src/farmbench/engine/scoring.ts#collectRawSums` counts `futuresMarginAssetCents` at par | source-verified |

## Trace

Positions -> margin asset -> NAV; covenant inputs read NAV at day 306.

## Gaps

None.
