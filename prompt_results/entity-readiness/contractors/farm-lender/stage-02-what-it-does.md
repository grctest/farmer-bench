# Stage 2 - What it actually does versus what it only records

Verdict: **Functional.** Package status, covenant results and liens are consumed by downstream gates, not merely appended as records.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Package completeness changes the line limit and spread | `src/farmbench/engine/lender.ts#lenderPackageStatus`, `#operatingLineLimit:391-403`; persisted by `finance-credit.ts#file_lender_package:684-728` | source-verified |
| Persisted limit is honoured at draw time | `src/farmbench/tools/registry/finance.ts:400-421` (`lenderLineLimitCents`) | source-verified |
| Package spread feeds the Night interest rate | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:74-86` (`lenderLineSpreadPts`, `lender_spread_step_up_pts`) | source-verified |
| Covenant breach posts a real fee and step-up | `lender.ts#checkLenderCovenants:1111-1166` (`postLedgerEntry` on `professional_fees`/`cash`, `lender_spread_step_up_pts`) | source-verified |
| Unpaid breach defaults the line | `lender.ts:1169-1210` -> `credit.ts#recordLoanDefaultConsequences` (rating event + lender reputation) | source-verified |
| Pledge blocks sale | `lender.ts#lienSaleGuard:846-851`, `#pledgedSaleAllowed:952-964`; `transaction-friction.ts#LIEN_LOCK_MODE` memo-only for default liens | source-verified |
| Pledge adds borrowing headroom | `finance-credit.ts:846-854`; `credit.ts#pledgedCollateralHeadroomCents` | source-verified |
| Release removes headroom | `finance-credit.ts:966-969` -> `lender.ts#deriveCollateralFunds:777-795` | source-verified |
| Returned payment downgrades rating and adds a supplier hold | `finance-credit.ts:1149-1165`; hold read by `credit.ts#supplierHoldOnRecord` | source-verified |
| Denial tool is advisory only | `finance-credit.ts:735-772` returns `ADVISORY_ONLY`; authoritative denial is written only by `request_credit` (`:335-346`) | source-verified |

## Trace

`file_lender_package` -> year-stamped `lender_doc:<year>:<doc>` markers -> `lenderFiledDocuments` -> `lenderPackageStatus` -> `operatingLineLimit` -> funds `lender_line_limit:<year>:cents` / `lender_line_spread:<year>:pts` -> `borrow_operating_line` ceiling and `interestAccrualNight` rate. Pledge -> `collateral_pledge:<id>` + `collateral_value:<id>` -> `pledgedCollateralValueCents`/headroom -> draw ceiling and sale guard.

## Notes

- `pledge_collateral` records real state, but the headroom it grants is not reconciled against the borrowing base (LENDER-02).
- `record_credit_denial` is deliberately non-authoritative; it does not unlock government-direct underwriting.
