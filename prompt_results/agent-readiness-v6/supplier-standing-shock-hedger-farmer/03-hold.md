# Stage 3 — Hold

Gate: a supplier hold blocks procurement with an enabling tool, cleared only by the
documented action. Verdict: **PARTIAL** (clearing is specific and fee-gated; the hold
blocks supplier *credit* only, not `order_input` procurement — SUP-02).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `record_returned_payment` (`finance-credit.ts:1070`, places hold), `clear_supplier_hold` (`:1152`, schema extras `all`, `reinstate`), `request_credit` (consumes hold) |
| Registration / availability | `financeCreditToolEntries` spread via `tools/registry/finance.ts:282`; M/A/E |
| Handler | Place: posts `RETURNED_PAYMENT_FEE_CENTS` (3,500¢), downgrades rating, adds `supplier_hold[:<supplierId>]`, removes that supplier's reinstatement marker (`:1102`). Clear: requires `reinstate:true` (posts 3,500¢ fee) or existing marker, else `REINSTATEMENT_REQUIRED`; all-holds needs `all:true`; success records `supplier_payment_reinstated:` marker (`lender.ts:1258`) |
| Engine mutation | `supplierHoldOnRecord` (`credit.ts:795`) consulted **only** in `request_credit` for product `supplier_credit` → `SUPPLIER_HOLD` denial (`finance-credit.ts:300`). `placeInputOrder`/`order_input` never consult it |
| Scheduler / Night caller | None — no settlement produces a returned-payment event; placement is a caller-invoked tool with a caller-chosen `supplierId` |
| Persisted state / invariants | Hold/reinstatement markers in `programsState.applications`; rating marker `credit_rating:` |
| Observation | `RETURNED_PAYMENT` / `SUPPLIER_HOLD_RELEASED` notices; `get_credit_status` prerequisites publish `supplierHold` (via `request_credit` data `prerequisites.supplierHold`) |
| Ledger / NAV | Fee postings (fines→cash on placement; professional_fees→cash on reinstatement) hit NAV once each |
| Exact symbols | `SUPPLIER_HOLD_PREFIX`, `supplierHoldOnRecord`, `recordSupplierReinstatement`, `hasSupplierReinstatement`, `SUPPLIER_REINSTATEMENT_FEE_CENTS` |

**Reality:** the documented action to clear is real and specific. But a held supplier
still sells prepaid inputs via `order_input`, and the hold itself originates from a
self-service recording tool rather than a payment event — repeatable placement/clear
cycles each charge the caller the two 3,500¢ fees, so abuse is self-priced, yet
"blocks procurement" (prompt gate) is false for cash orders. SUP-02.
