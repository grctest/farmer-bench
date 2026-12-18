# Stage 3 — Hold

**Claim under test:** a supplier hold blocks procurement with an enabling tool and is cleared only by the documented action.

**Verdict: Fully functional, with one scope clarification.** All seven gates pass in current source. The hold is a **supplier-credit financing** block (`request_credit` product `supplier_credit`), matching the published tool description and `lat.md/finance.md#Credit and debt`; it does **not** gate cash `order_input`. No evidence was found that the design intends a cash-purchase refusal.

## Evidence matrix

| Gate | Evidence (current symbol) | Class |
|---|---|---|
| Exposed | `record_returned_payment` (order 21.95, phase `M/A/E`) and `clear_supplier_hold` (order 21.96, phase `M/A/E`, schema adds `all`/`reinstate`), both domain `finance`; denial names `clear_supplier_hold` | source-verified |
| Reachable | `supplierHoldOnRecord` reads persisted `programsState.applications`; any supplier id is accepted as a suffix | source-verified |
| Executed | Returned payment posts one balanced `fines`/`cash` fee entry and stamps the hold marker + downgraded credit rating | source-verified |
| Effective | `creditProductAvailable('supplier_credit', …, {supplierHold:true})` → `{available:false, reason:'SUPPLIER_HOLD'}`; `request_credit` returns `CREDIT_DENIED` with `reason: 'SUPPLIER_HOLD'` | source-verified |
| Observable/recoverable | Denial `enablingTool: clear_supplier_hold`; `get_credit_status` is the read path; hold-cleared notice `SUPPLIER_HOLD_RELEASED` | source-verified |
| Settled/durable | Hold and reinstatement markers live in `programsState.applications`, surviving save/load; `recordSupplierReinstatement` is idempotent | source-verified |
| Repeatable/economical | `clear_supplier_hold` refuses when no hold (`NO_HOLD`) or without a paid reinstatement (`REINSTATEMENT_REQUIRED`); `uniqueNoticeId` prevents duplicate notices | source-verified |

## Complete end-to-end trace

**Public tool / action + schema.**
- `record_returned_payment` — `tools/registry/finance-credit.ts#financeCreditToolEntries`: order 21.95, domain `finance`, action `returned_payment`, phase `M/A/E`. Generated/migration schema; handler reads `supplierId`/`supplier_id`. Description: "…places a supplier hold that blocks new supplier credit until cleared."
- `clear_supplier_hold` — order 21.96, action `clear_hold`, phase `M/A/E`; hand-written extra args via `schemaWithExtraArgs('clear_supplier_hold','finance',{ all:boolean, reinstate:boolean })` plus supplier id keys from the domain schema.
- `request_credit` — order 21.6, action `borrow_credit`, phase `M/A/E`, reads `product`, `amountCents`/`amount`, optional `supplierId`.

**Registration / availability predicate.** All are registered in `TOOL_REGISTRY` and provider-admitted via `providerVisibleTools()`; `availableToolsForState` keeps them in `M/A/E` with no extra prerequisite. Dispatcher guard chain applies before invocation.

**Handler.**
- `record_returned_payment.invoke`: posts `RETURNED_PAYMENT_FEE_CENTS` as `fines` debit / `cash` credit; computes `priorRating = creditRatingFromApplications(applications)`, `nextRating = applyReturnedPaymentEvent(priorRating)`; sets `holdKey = 'supplier_hold[:<supplierId>]'`; removes any stale `CREDIT_RATING_PREFIX` and reinstatement marker, then appends the new rating and hold; emits notice `RETURNED_PAYMENT`.
- `clear_supplier_hold.invoke`: builds `holdKey`; requires `all:true` when no supplier id; removes hold markers; if no reinstatement marker, requires `reinstate:true` and cash ≥ `SUPPLIER_REINSTATEMENT_FEE_CENTS` (3,500c), posting `professional_fees` debit / `cash` credit; records the reinstatement marker and emits `SUPPLIER_HOLD_RELEASED`.
- `request_credit.invoke`: `holdOnRecord = supplierHoldOnRecord(applications, supplierId?)`; for `product === 'supplier_credit' && holdOnRecord`, returns `CREDIT_DENIED` with `reason:'SUPPLIER_HOLD'` and `enablingTool: creditDenialEnablingTool(reason) = 'clear_supplier_hold'`, and deliberately does **not** record a commercial denial for that reason (`decision.reason !== 'SUPPLIER_HOLD'` guard).

**Engine mutation.** `engine/credit.ts#creditProductAvailable` (line ~806) is the authority: `if (product === 'supplier_credit' && prerequisites.supplierHold === true) return {available:false, reason:'SUPPLIER_HOLD', lagDays}`. `#supplierHoldOnRecord` matches `SUPPLIER_HOLD_PREFIX = 'supplier_hold'`. `#lenderStandingTermFactor` is a separate lender-reputation term factor, not the supplier hold. `engine/lender.ts#SUPPLIER_REINSTATEMENT_PREFIX`/`#hasSupplierReinstatement`/`#recordSupplierReinstatement` own the reinstatement marker; `#SUPPLIER_REINSTATEMENT_FEE_CENTS = 3_500` is the published fee.

**Scheduler / Night caller.** No Night pass clears a supplier hold: the only writer is `clear_supplier_hold.invoke` and the only writer of the hold is `record_returned_payment.invoke`. `request_credit` schedules a `credit_disbursement` only when approved; a hold blocks that scheduling at tool time. The reinstatement fee is posted immediately by the clearing tool, not at Night.

**Persisted state / invariants.** `programsState.applications` carries `supplier_hold`, `supplier_hold:<id>`, `credit_rating:<rating>`, commercial-denial and `supplier_payment_reinstated:<id>` markers; the same seam is used by supply-shock and input-order once-markers without key collisions (distinct prefixes). No dedicated invariant enumerates hold markers; the string-prefix authority is `credit.ts#supplierHoldOnRecord` / `lender.ts#hasSupplierReinstatement`.

**Observation / alert.** `RETURNED_PAYMENT` and `SUPPLIER_HOLD_RELEASED` notices; `clear_supplier_hold` failure payloads name `get_credit_status` / `borrow_operating_line` / `clear_supplier_hold` as next steps; `request_credit` denial names `clear_supplier_hold`.

**Ledger / NAV settlement.** Fee postings are balanced and update `finance.cashCents` from `accountBalanceCents(ledger,'cash')`; `computeNav` reads the same cash/ledger state. Blocked supplier credit posts nothing, so no NAV figure can be inflated by a held request.

**Scope clarification (source-verified).** `tools/registry/inputs.ts#inputsToolEntries` (`order_input` handler) does **not** call `supplierHoldOnRecord`; `placeInputOrder` gates only on cash, product/supplier catalog membership, refuge, stock, strike, rationing and price. Therefore a recorded hold does not stop a cash input purchase — it stops `supplier_credit` financing. This matches the documented "blocks new supplier credit" wording; it is recorded as Low finding HOLD-01 so the prompt's broader "blocks procurement" phrasing is not silently overclaimed.

**Exact source symbols.** `tools/registry/finance-credit.ts#financeCreditToolEntries` (three tools above), `#creditDenialEnablingTool`; `engine/credit.ts#creditProductAvailable`, `#SUPPLIER_HOLD_PREFIX`, `#supplierHoldOnRecord`, `#lenderStandingTermFactor`; `engine/lender.ts#SUPPLIER_REINSTATEMENT_FEE_CENTS`, `#SUPPLIER_REINSTATEMENT_PREFIX`, `#hasSupplierReinstatement`, `#recordSupplierReinstatement`; `engine/scoring.ts#computeNav`.

**Evidence class:** source-verified.
