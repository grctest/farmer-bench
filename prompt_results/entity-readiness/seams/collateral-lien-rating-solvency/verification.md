# Verification - collateral/lien/rating/solvency

## Fixed setup

- Seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed**.

## Verified in source

- `credit.ts#pledgedCollateralValueCents` (:835), `#applyCreditRatingEvent`
  (:511), `#applyOverdraftDistress` (:579), `#lenderStandingTermFactor` (:777),
  `#creditRatingFromApplications` (:457), `#creditDecision` (:259).
- `lender.ts#lienSaleGuard` (:815), `#hasWarehouseReceipt` (:161),
  `#deriveCollateralFunds` (:746), `#resolveCollateralValueCents` (:709),
  `#lenderStandingBand` (:1167), `#operatingLineLimit` (:378).
- `finance.ts#borrowOperatingLine` (:273); `finance-credit.ts` pledge/release/
  payoff/request_credit handlers.
- `finance/lending-night.ts#covenantsNight` (:162-207).

## Could not verify

- Runtime effect of a rating downgrade on a subsequent draw (source shows the
  draw path never reads the rating).
- Whether every sale alias calls `lienSaleGuard` (rg call-site list only).
- CLN-01: the current distress path is year-marked and once-only, so no
  compounding is visible in source; a runtime confirmation was not performed.

## Queries used (rg patterns)

- `export function (pledgedCollateralValueCents|applyCreditRatingEvent|applyOverdraftDistress|lenderStandingTermFactor)`
- `export function (lienSaleGuard|hasWarehouseReceipt|borrowingBaseCents|eligibleCollateralCents|recordCollateralPledge|recordLienRelease)`
- `deriveCollateralFunds|pledgedCollateralValueCents|pledgedCollateralHeadroomCents`
- `lienSaleGuard\(`, `applyCreditRatingEvent|applyOverdraftDistress`,
  `lenderStandingTermFactor|hasWarehouseReceipt\(`,
  `operatingLineLimit\(|lenderStandingBand|LENDER_BAND_TERMS`,
  `recordLoanDefaultConsequences|applyCreditRatingEvent`,
  `OVERDRAFT_DISTRESS|distress_fee`

## Evidence-class summary

- source-verified: all stage facts and findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: the prompt's resolved-item notes and the CLN-01 caveat were
  treated as historical and re-checked against current source.
