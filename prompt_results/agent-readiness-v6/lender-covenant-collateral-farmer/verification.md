# Verification - lender covenant collateral

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `financeToolEntries`, `financeCreditToolEntries`, `covenantInputsFromState`, `covenantResults`, `covenantRemedy`, `checkLenderCovenants`, `covenantsNight`, `eligibleCollateralFromState`, `borrowingBaseFromState`, `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lenderPackageStatus`, `operatingLineRollover`, `rolloverOperatingLine`, `interestAccrualNight`, `guaranteePricingCents`, `creditDecision`, `creditRateBps`, `CALIBRATED_LENDERS`, `applyOverdraftDistress`, `applyRatingEvent`, `commercialDenialOnRecord`, `settleDueCreditDisbursements`, `recordWarehouseReceipt`, `hasWarehouseReceipt`.
- Read `withCovenantMarker`, the borrow handler marker branch and the covenant input that reads it.
- Confirmed the guarantee quote/posting share `guaranteePricingCents`/`GUARANTEE_FEE_BPS`.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "COVENANT_NEW_DEBT_MARKER" src/farmbench --include='*.ts'
sed -n '440,470p' src/farmbench/tools/registry/finance.ts
sed -n '1025,1040p' src/farmbench/engine/lender.ts
```
