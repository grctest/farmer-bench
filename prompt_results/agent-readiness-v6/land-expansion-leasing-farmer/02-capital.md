# Stage 2 - Capital

Credit requests must run state-derived underwriting with caller rating/price rejected, scheduled disbursement, interest, debt sync, collateral/lien guards and denial recovery.

## Trace

- **Exposed.** `request_credit`, `borrow_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien` (+ aliases), `file_lender_package`.
- **Reachable.** `request_credit` accepts published term products only (equipment_term, government_direct, government_direct_ownership, government_guaranteed, storage_facility, dealer_financing, supplier_credit); operating line and emergency micro have their own tools. Collateral must resolve to a real machine, structure or receipted lot.
- **Executed.** `creditRatingFromApplications` derives the rating; a caller `rating` is pushed to `ignoredArgs`. `creditDecision`/`creditRateBps` price terms; approved amounts are capped and may be scheduled for Night disbursement. `pledge_collateral` records the pledge marker and headroom; `release_lien` requires a posted payoff; `pay_off_lien` pays the actual operating-loan ledger balance and syncs debt.
- **Effective.** Denials return a decision with reasons and recovery tools; a D rating takes the denial path. Interest accrues on Night (`interestAccrualNight`) and settlement sweeps post from the same ledger.
- **Observable.** Responses publish rating, cap, rate, ignored args and enabling tools (`borrow_operating_line`, `pledge_collateral`, `pay_off_lien`, `release_lien`).
- **Settled.** Cash, loans and receivables post through the balanced ledger; lien guards block sale of pledged collateral.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Underwrite | `request_credit` | finance-credit | decision | disbursement | applications, funds | [[src/farmbench/engine/credit.ts#creditDecision]] | source-verified |
| Rate | - | `creditRateBps` | - | - | - | [[src/farmbench/engine/credit.ts#creditRateBps]] | source-verified |
| Operating line | `borrow_operating_line` | handler | debt + cash | - | finance, ledger | [[src/farmbench/engine/finance.ts#borrowOperatingLine]] | source-verified |
| Term loan | `request_credit` | handler | loan issue | Night service | termLoans | [[src/farmbench/engine/finance.ts#issueTermLoan]] | source-verified |
| Collateral | `pledge_collateral` | handler | pledge marker | - | applications | [[src/farmbench/engine/lender.ts#recordCollateralPledge]] | source-verified |
| Lien guard | sale tools | `lienSaleGuard` | refusal | - | applications | [[src/farmbench/engine/lender.ts#lienSaleGuard]] | source-verified |
| Interest | Night | `interestAccrualNight` | interest accrual | finance Night | ledger | [[src/farmbench/engine/finance/lending-night.ts#interestAccrualNight]] | source-verified |

## Result

**Fully functional.** Underwriting, caps, caller-rating rejection, disbursement, interest, debt sync and lien recovery are wired. Not runtime-probed.
