# Stage 8 - Cancellation, penalties and failure modes

**Contract:** `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold` and `release_lien` have specific, non-destructive rejection paths; denial and returned payment have defined consequences; `lienSaleGuard` blocks a sale of pledged collateral with `SALE_REQUIRES_LIEN_RELEASE` until release; a failed path cannot mint cash, clear a hold without cause or release a lien wrongly.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `record_credit_denial` specific path | Empty product -> `VALIDATION_ERROR`; otherwise writes `unverified_denial_claim:<product>` once and returns `ADVISORY_ONLY` with `authoritative: false`, `enablingTool: request_credit` | source-verified |
| Denial consequence | Advisory only by design; the authoritative denial marker is written only by an adverse `request_credit` on a commercial product and unlocks government direct | source-verified |
| `record_returned_payment` consequence | Posts `RETURNED_PAYMENT_FEE_CENTS` 3,500 to `fines`/`cash`, downgrades the rating via `applyReturnedPaymentEvent`, writes `supplier_hold[:supplier]` and a notice | source-verified |
| Returned payment non-destructive / idempotent | Each call posts another fee and another downgrade; there is no once-key or marker check for the fee, and no cash check before posting | source-verified |
| `clear_supplier_hold` paths | No hold -> `NO_HOLD`; hold without reinstatement -> `REINSTATEMENT_REQUIRED`; `reinstate: true` posts 3,500 and records `supplier_payment_reinstated:*`; missing supplier without `all: true` -> `PRECONDITION_FAILED`; no cash -> `INSUFFICIENT_FUNDS` | source-verified |
| Hold cannot be cleared for free | A prior reinstatement marker authorizes clearing, including an `all` marker for any supplier | source-verified |
| `release_lien` paths | Empty id -> `VALIDATION_ERROR`; no pledge -> `NOT_PLEDGED`; no payoff -> `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien`; success -> `LIEN_RELEASED` notice and funds rebuild | source-verified |
| `lienSaleGuard` block | `pledgedSaleAllowed(pledged, consent)` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` `pay_off_lien` or `release_lien` | source-verified |
| Lien sale gate at every outlet | verified callers include structures, markets (spot/product/specialty/channels/elevator), machinery and auctions, leases, manure, perennial blocks, fish, power export and forward contract delivery; **not** `donate` | source-verified |
| Failed path cannot mint cash | no credit handler credits cash without a matching debit/liability; the returned-payment and waiver fees only debit cash | source-verified |
| Release cannot happen without any payment | `pay_off_lien` requires `cashCents >= operating principal` when principal > 0; when principal is 0 it records a free payoff | source-verified |
| Release is bound to the debt it secures | pledge records carry no loan binding; one operating-line payoff authorizes releases for every pledged asset | source-verified |

## Trace

- **Public tool/action and exact schema:** `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold` (`supplierId`, `all`, `reinstate`), `release_lien`, `pay_off_lien`, `record_collateral_pledge`/`record_lien_release` aliases.
- **Registration and availability predicate:** unconditional, phase `M/A/E`.
- **Handler:** `finance-credit.ts` entries listed above.
- **Engine mutation:** `recordLienPayoff`, `recordLienRelease`, `applyReturnedPaymentEvent`, `recordSupplierReinstatement`, `postLedgerEntry`.
- **Scheduler/Night caller:** none for these tools; downstream Night covenant check reads the markers.
- **Persisted state and invariants:** `applications` markers, `funds.collateral_value:*`, `finance.cashCents`; `assertProgramsState` validates markers/funds.
- **Observation/alert:** `RETURNED_PAYMENT`, `SUPPLIER_HOLD_RELEASED`, `LIEN_RELEASED`, `COLLATERAL_PLEDGED` notices; `lenderObservation`.
- **Ledger/NAV settlement:** returned-payment and reinstatement fees post balanced entries; payoff reduces `operating_loan` and cash.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#recordLienRelease`, `#lienSaleGuard`; `src/farmbench/tools/registry/finance-credit.ts#pay_off_lien`, `#record_returned_payment`, `#clear_supplier_hold`.
- **Evidence class:** source-verified.

## Assessment

Rejections are specific and non-destructive: each refusal returns a code and the enabling tool, and no failed path mints cash. Two real defects remain:

- **Lien release is not bound to the secured debt.** `pay_off_lien` pays the operating-line principal and stamps a payoff for one collateral id; after that, any other pledged id can be "paid off" at zero principal and released. A single payment therefore unlocks every pledge, including pledges made to secure other debt.
- **Returned payment is repeatable.** Each call charges 3,500 cents and downgrades the rating again; there is no once-key. This cannot mint cash, but it is a repeatable penalty and can push cash negative.

The supplier-hold path is otherwise sound: the hold blocks new supplier credit, clearing requires a paid reinstatement or a prior one, and the fee posts once per reinstatement marker.

## Findings

- LEND-01 (lien release not bound), LEND-12 (returned payment repeatable).
