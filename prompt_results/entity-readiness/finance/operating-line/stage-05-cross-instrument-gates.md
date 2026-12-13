# Stage 5 - Cross-instrument gates

Verdict: **Pass** (source-verified). The lien gate, covenant thresholds and insurance requirements are all real, and each sale outlet asks the shared gate.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Lien sale guard | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`; `SALE_REQUIRES_LIEN_RELEASE` at `sell_machine`, `sell_structure`, auction settlement, lot sale paths | source-verified |
| Covenant check day 306 | `#COVENANT_CHECK_DAY = 306`, evaluated by `#checkLenderCovenants` in `covenantsNight` | source-verified |
| Thresholds | `#COVENANT_THRESHOLDS`: 500,000c working capital, 0.6 debt/NAV, 1.2 current ratio, 200,000c capex cap | source-verified |
| Breach consequences | `#covenantRemedy` posts a waiver fee, records cure-by day, raises the line spread (`lender_spread_step_up_pts`) and marks the application | source-verified |
| Capex tracking | `withCovenantCapex` records equipment capex into the covenant funds key | source-verified |
| Insurance-maintained requirement | lender package documents and policy deadlines are checked by `checkLenderCovenants`/`lenderPackageStatus` | source-verified |
| Collateral pledge/release | `#recordCollateralPledge`, `#recordLienRelease`, `#pledgedCollateralValueCents` skips released ids | source-verified |

## Trace

`pledge_collateral` / `release_lien` / `pay_off_lien` (`finance-credit.ts`) -> applications/funds -> draw headroom and sale gates -> `checkLenderCovenants` at day 306 -> spread step-up -> `interestAccrualNight`.

## Gaps

None.
