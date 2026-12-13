# Stage 5 - Cross-instrument gates

Verdict: **Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Lien sale guard | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`; `SALE_REQUIRES_LIEN_RELEASE` across machine, structure, lot and auction outlets | source-verified |
| Covenant day and thresholds | `#COVENANT_CHECK_DAY = 306`; 500,000c / 0.6 / 1.2 / 200,000c | source-verified |
| Covenant consequences | `#covenantRemedy` waiver fee, cure-by, spread step-up | source-verified |
| Insurance-maintained requirement | package documents and policy deadlines checked in `#checkLenderCovenants`/`#lenderPackageStatus` | source-verified |
| Term loan counted in debt/NAV | `src/farmbench/engine/scoring.ts#collectRawSums` adds `termLoanDebt` (excluding land-mortgage twins) | source-verified |
| Borrowing base and collateral | `#borrowingBaseCents`, `#eligibleCollateralCents`, `#pledgedCollateralValueCents` | source-verified |

## Trace

`pledge_collateral`/`release_lien`/`pay_off_lien` -> applications/funds -> term-loan issuance and sale gates -> day-306 covenant check -> spread step-up.

## Gaps

None.
