# 08 — Cancellation, penalties and failure modes

Verdict: **Partially functional**. The rejection paths are specific, non-destructive and registered; a failed path cannot mint cash, clear a hold without cause, or release a lien without a payoff. The one failure mode that does corrupt state is the duplicate-document package filing (Critical), and one sale outlet bypasses the lien gate (High).

## Evidence matrix

| Tool | Rejection path | Registered code | Non-destructive | Evidence |
|---|---|---|---|---|
| `request_credit` | bad product → `VALIDATION_ERROR`; bad amount → `VALIDATION_ERROR`; pending/year duplicate → `DUPLICATE_CREDIT_REQUEST` (also `DUPLICATE_FINANCING` guard); denial → `CREDIT_DENIED`; lag past horizon → `LEAD_TIME_EXCEEDS_HORIZON`; short down payment/fee → `INSUFFICIENT_FUNDS` | yes | returns original state on refusal | source-verified |
| `file_lender_package` | no recognized docs → `VALIDATION_ERROR`; unresolved docs → `MISSING_DOCUMENT` with `missingEvidence`; bare-name or unverified projection → `MISSING_DOCUMENT` | yes | state unchanged on refusal; **but** duplicate docs in one call persist duplicates and corrupt invariants | source-verified (Critical) |
| `pledge_collateral` | missing id → `VALIDATION_ERROR`; receipted-less lot → `INELIGIBLE_COLLATERAL`; unknown asset → `UNKNOWN_COLLATERAL`; caller value ignored | yes | no mutation on refusal | source-verified |
| `release_lien` | not pledged → `NOT_PLEDGED`; secured loan has balance → `PAYOFF_REQUIRED`; no payoff → `PAYOFF_REQUIRED` | yes | unchanged | source-verified |
| `pay_off_lien` | not pledged → `NOT_PLEDGED`; short cash → `INSUFFICIENT_FUNDS`; missing bound loan → `PAYOFF_REQUIRED`; term repayment error → `INVALID_AMOUNT` | yes | no cash minting; posts only principal balance | source-verified |
| `record_credit_denial` | empty product → `VALIDATION_ERROR`; repeat → idempotent | yes | advisory only; does not unlock underwriting | source-verified |
| `record_returned_payment` | repeat same supplier/year → `ALREADY_SETTLED` | yes | posts 3,500¢ fee once; downgrades rating; sets hold | source-verified |
| `clear_supplier_hold` | missing `all:true` for all-clears → `PRECONDITION_FAILED` (`EXPLICIT_ALL_REQUIRED`); no hold → `NO_HOLD`; no reinstatement → `REINSTATEMENT_REQUIRED`; short cash → `INSUFFICIENT_FUNDS` | yes | no mutation on refusal | source-verified |
| `lienSaleGuard` | pledged + no release → `SALE_REQUIRES_LIEN_RELEASE` (with `enablingTool`) | yes | pure read; used by most outlets; **not** by `settle_negotiated_sale` / `trade_with_neighbour` sell | source-verified (High) |

## Failure-mode trace

1. **Returned payment.** `record_returned_payment` (`finance-credit.ts:1427`) posts `fines` debit / `cash` credit = `RETURNED_PAYMENT_FEE_CENTS` (3,500¢), applies `applyReturnedPaymentEvent` (rating steps down: A→B→C→D), records `supplier_hold` and `returned_payment:<year>:<supplier>` markers, and emits `NOTICE-RETURNED-PAYMENT`. A repeated call for the same supplier/year returns `ALREADY_SETTLED` with fee 0 (no double fee). `request_credit` for `supplier_credit` with that hold returns `CREDIT_DENIED` with reason `SUPPLIER_HOLD` and enabling tool `clear_supplier_hold`.
2. **Clear hold.** `clear_supplier_hold` (`:1524`) requires either `reinstate: true` (posts `SUPPLIER_REINSTATEMENT_FEE_CENTS = 3,500` to `professional_fees`/`cash`, only if cash covers it) or a pre-existing `supplier_payment_reinstated:<id|all>` marker. It removes the matching hold(s), records the reinstatement marker, and emits `NOTICE-HOLD-CLEARED`. It cannot clear a hold without paying or having paid.
3. **Lien release.** `release_lien` (`:1088`) requires a recorded pledge and either:
   - a bound loan (`collateral_secured:<id>:<loanId>`) whose balance is inbound to zero (else `PAYOFF_REQUIRED`), or
   - a posted payoff artifact (`lender_payoff:<id>`).
   `pay_off_lien` (`:1211`) pays the bound term loan via `repayTermLoan` when bound, otherwise pays the full `operating_loan` principal; it returns `INSUFFICIENT_FUNDS` with `enablingTool: 'sell_spot'` when cash is short (it explicitly notes borrowing can't close the gap).
4. **Failed paths cannot mint.** No failure path posts a ledger entry; only successful declined/returned fee paths post, and both have persisted markers plus exact amounts. `pay_off_lien` uses `accountBalanceCents(ledger,'operating_loan')` (not a caller amount) and reconciles `finance.debtCents` via `syncDebt`.
5. **Duplicate package document path** (Critical): `file_lender_package` with repeated document names in one call persists duplicate application entries; the next `assertStateInvariants` throws. This is deterministic and reachable from a provider-valid arg array.

## Notes

- `record_returned_payment` is idempotent per supplier per year; an agent cannot be charged twice for the same returned payment, which also means a second distinct returned payment in the same year for the same supplier is silently absorbed.
- `pay_off_lien` for an unbound pledge writes a payoff marker when operating principal is 0 (so `release_lien` can then succeed). The marker is not cleared when new debt is drawn afterwards, so an unbound collateral release is not tied to a debt balance; consider binding all pledges to a loan or invalidating the payoff marker on new draws.
