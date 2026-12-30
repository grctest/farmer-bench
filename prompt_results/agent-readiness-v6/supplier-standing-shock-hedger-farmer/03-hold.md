# Stage 3 — Hold

**Question:** does a supplier hold block procurement with an enabling tool, and is it cleared
only by the documented action?

## Verdict

**Pass for the supplier-credit procurement path, with readout gaps.** `record_returned_payment`
places the hold and downgrades the rating; `request_credit` with `product: supplier_credit`
returns `CREDIT_DENIED` with `enablingTool: clear_supplier_hold`; `clear_supplier_hold`
refuses a bare clear (`REINSTATEMENT_REQUIRED`) until a paid reinstatement is recorded.
Gaps: `get_credit_status` does not disclose the hold (SSH-03); ordinary `order_input` is not
gated (SSH-04); a bare global hold cannot be cleared by supplierId (SSH-08). Runtime was
not re-probed.

## Evidence matrix

| Gate | Status | Tool / symbol | Evidence class | Notes |
|---|---|---|---|---|
| Exposed | Pass | `record_returned_payment` (`finance-credit.ts:1427`), `request_credit` (`:239`), `clear_supplier_hold` (`:1524`), `get_credit_status` (`finance.ts:1333`) | source-verified | All provider-visible, phases `M/A/E` / `*`. |
| Reachable | Pass | Hold marker written to `programsState.applications` by `record_returned_payment`; denial path reads `supplierHoldOnRecord` (`credit.ts:938`) | source-verified | This mirrors the existing seed `supplier_hold:<id>` marker. |
| Executed | Pass | `request_credit` (`finance-credit.ts:375`, `:414`) blocks `supplier_credit` with `reason: 'SUPPLIER_HOLD'`; `creditDenialEnablingTool` (`:161`) returns `clear_supplier_hold` | source-verified | Block is enforced only for the `supplier_credit` product. |
| Effective | Pass | `creditProductAvailable` (`credit.ts:796`) returns `available:false`; `creditDecision` path short-circuits to denied | source-verified | The hold suppresses loan approval and therefore the procurement financing route. |
| Observable and recoverable | **Partial (SSH-03, SSH-08)** | `record_returned_payment` data returns `supplierHold` and posts a `RETURNED_PAYMENT` notice; `clear_supplier_hold` returns `REINSTATEMENT_REQUIRED` with `enablingTool` | source-verified | `get_credit_status` has no hold field; a global bare hold is invisible to per-supplier clear. |
| Settled and durable | Pass | `supplierHoldOnRecord` (`credit.ts:938`), `hasSupplierReinstatement`/`recordSupplierReinstatement` (`lender.ts:1555-1570`) | source-verified | Hold marker and reinstatement marker persist in `programsState.applications`. |
| Repeatable and economical | Pass | Same-year replay guarded by `returnedMarker` (`returned_payment:<year>:<supplierId or all>`) → `ALREADY_SETTLED`; hold cleared once | source-verified | A stale same-year filing cannot reissue the hold. A later-year filing can hold again by design. |

## Complete trace

| Layer | Exact source symbol | Detail | Evidence class |
|---|---|---|---|
| Public tool / action | `record_returned_payment`, `clear_supplier_hold`, `request_credit` (`finance-credit.ts`), `get_credit_status` (`finance.ts`) | `clear_supplier_hold` args: `supplierId`/`supplier_id`, `reinstate`, `all`. | source-verified |
| Exact schema | `schemaWithExtraArgs('clear_supplier_hold','finance',{all:boolean,reinstate:boolean})`; `request_credit` domain schema; `record_returned_payment` domain schema | Normalized by `normalizeToolArgKeys`; validated by `validateToolArgs`. | source-verified |
| Registration & availability predicate | `financeCreditToolEntries` (`finance-credit.ts:236…`), `financeToolEntries` (`finance.ts:1333`), `TOOL_REGISTRY` | `M/A/E` for writers, `*` for `get_credit_status`; all admitted. | source-verified |
| Handler | `record_returned_payment.invoke` → `applyReturnedPaymentEvent` (`credit.ts:952`); `request_credit.invoke` → `supplierHoldOnRecord` + `creditProductAvailable`; `clear_supplier_hold.invoke` → `hasSupplierReinstatement`/`recordSupplierReinstatement` | Each handler returns a replacement `FarmState`; dispatcher commits atomically. | source-verified |
| Engine mutation | `programsState.applications` gains `supplier_hold:<id>` (or bare `supplier_hold`), `credit_rating:C`, `returned_payment:<year>:<id>`; `clear_supplier_hold` removes hold and adds `supplier_payment_reinstated:<id>` after posting the fee | `recordSupplierReinstatement` (`lender.ts:1563`) and `hasSupplierReinstatement` (`:1555`) are the single authority. | source-verified |
| Scheduler / Night caller | No Night caller; the hold/clear are synchronous tool transitions. | `get_credit_status` / request-time checks are the only readers. | source-verified |
| Persisted state & invariants | `programsState.applications` (with `get_credit_status` reading `creditRatingFromApplications`) and `state.finance` | `assertReputation`/general state invariants bound the arrays via `FarmState` invariants; no dedicated hold invariant. | source-verified |
| Observation / alert | `RETURNED_PAYMENT` notice (`finance-credit.ts:1505`); `SUPPLIER_HOLD_RELEASED` notice (`:1662`); `clear_supplier_hold` data `supplierHold`, `cleared`, `reinstatementFeeCents` | No `get_credit_status` hold field; no hold alert mapped in `observe-alerts.ts`. | source-verified |
| Ledger / NAV settlement | `record_returned_payment`: debit `fines`, credit `cash` for `RETURNED_PAYMENT_FEE_CENTS` (3,500c); `clear_supplier_hold` with `reinstate:true`: debit `professional_fees`, credit `cash` for `SUPPLIER_REINSTATEMENT_FEE_CENTS` (3,500c); both feed `computeNav` (`scoring.ts:1141`) | Fees post once; NAV moves with cash and expense. | source-verified |

## Findings touching this stage

- **SSH-03 (Medium)** — `get_credit_status` omits `supplierHold`, so what-if `supplier_credit` can report available under a hold.
- **SSH-04 (Medium)** — the hold blocks only `supplier_credit`; ordinary `order_input` procurement is not gated.
- **SSH-08 (Low)** — a bare global hold blocks a supplier but cannot be cleared with a supplierId.

## Fixed-seed probe plan (not executed)

- Seed `shock-hedger-1`, ruleset `realism_v1`, standard opening farm, 365-day horizon.
- Would check: `record_returned_payment` → `request_credit(supplier_credit)` returns
  `CREDIT_DENIED / SUPPLIER_HOLD` with `enablingTool: clear_supplier_hold`; bare clear refuses;
  `reinstate:true` clears and restores credit; same-year replay returns `ALREADY_SETTLED`.
- **Not run** — no operator authorization for a dispatcher probe.
