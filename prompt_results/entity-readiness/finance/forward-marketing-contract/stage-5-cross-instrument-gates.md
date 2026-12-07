# Stage 5 - Cross-instrument gates

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Lien at delivery | each candidate lot checked; pledged lots are skipped and counted | `engine/marketing-contracts.ts:1128-1136` |
| Lien notice | shortfall notice names `pay_off_lien` when lots were blocked | `marketing-contracts.ts:1400-1405` |
| Guard | `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | `engine/lender.ts:815-825` | source-verified |
| Covenant day | `COVENANT_CHECK_DAY = 306`, thresholds 500,000c / 0.6 / 1.2 / 200,000c | `engine/lender.ts:76-100`, `:469-526` | source-verified |
| Insurance-maintained | covenant `insurance_maintained` | `engine/lender.ts:512-517` | source-verified |
| Sale-outlet coverage | forward delivery is one of 17 direct guard call sites + fish | see collateral-lien audit | source-verified |

## Trace

Forward delivery cannot consume pledged inventory: blocked lots are excluded and the shortfall path discloses the lien tool. The same guard is used across grain, equipment, livestock, storage and contract outlets, so the forward outlet is not a bypass. Covenants are evaluated from state at the review dates and Day 306.

## Stage verdict

**Fully functional.** The lien gate is present on the delivery path and the blocked state is disclosed.
