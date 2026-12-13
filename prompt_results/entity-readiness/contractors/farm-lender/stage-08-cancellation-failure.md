# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Partially functional.** Rejection paths are specific and usually non-destructive, but the payoff/release pair does not prove the secured debt is settled.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Denial is advisory provenance only | `finance-credit.ts#record_credit_denial:735-772` (`ADVISORY_ONLY`) | source-verified |
| Returned payment posts a fee, downgrades rating, adds a hold | `finance-credit.ts:1131-1201` | source-verified |
| Hold blocks new supplier credit | `credit.ts#supplierHoldOnRecord`; `finance.ts:318-328` (`SUPPLIER_HOLD`) | source-verified |
| Clearing a hold needs a paid reinstatement or a marker | `finance-credit.ts:1217-1352` (`REINSTATEMENT_REQUIRED`, `INSUFFICIENT_FUNDS`, `NO_HOLD`, `PRECONDITION_FAILED` for all-without-`all`) | source-verified |
| Lien sale refusal code and enabling tool | `lender.ts#lienSaleDecision:858-873`, `#lienSaleStatusForLot:901-922` (`SALE_REQUIRES_LIEN_RELEASE`, `pay_off_lien`/`release_lien`) | source-verified |
| Release refuses unpledged ids | `finance-credit.ts:912-925` (`NOT_PLEDGED`) | source-verified |
| Release refuses without a payoff artifact | `finance-credit.ts:927-937` (`PAYOFF_REQUIRED`) | source-verified |
| Payoff posts only the operating principal and syncs debt | `finance-credit.ts:1036-1118`; `finance.ts#syncDebt` | source-verified |
| Release can happen with term debt outstanding | see LENDER-03 | source-verified |
| Repeated returned payment posts repeated fees | see LENDER-07 | source-verified |

## Trace

Pledge -> sale attempt -> `lienSaleGuard`/`lienSaleStatusForLot` -> refusal -> `pay_off_lien` -> `release_lien` -> sale. Returned payment -> hold -> `request_credit(supplier_credit)` refusal -> `clear_supplier_hold(reinstate:true)` -> fee -> hold cleared.

## Notes

- No path was found that mints cash or clears a hold without a paid reinstatement or a pre-existing marker.
- The improper-release path (LENDER-03) is the main failure-mode gap.
