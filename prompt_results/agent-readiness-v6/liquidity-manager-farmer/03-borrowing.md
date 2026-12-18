# Stage 3 - Borrowing

Trace the operating line, term credit products and the emergency micro-loan, including state-derived
rating/rates/caps, required documents, consent markers, processing lag and scheduled disbursement, and prove
that caller rating/prime overrides cannot alter live underwriting.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - source-only audit |

## Tools in this stage

| Tool / action | Exported schema (key args) | Registration and availability | Handler | Engine mutation | Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `borrow_operating_line` (`borrow`) | `amountCents`, `amount`, `consent`, `dry_run` (M/A/E) | `finance.ts` order 20; no availability gate | `finance.ts` 364-485 | `borrowOperatingLine` (`finance.ts` 274-312) posts cash debit / operating_loan credit and raises `finance.debtCents` | `interestAccrualNight` auto-draws for negative cash and `serviceDueTermLoans` auto-draws for term-loan payments (`lending-night.ts` 63-103, `finance.ts` 640-732) | `finance.debtCents`, ledger `operating_loan`; summary invariant requires non-negative `debtCents` and cash = ledger cash (`invariants.ts` 242-273) | `emergencyLoan` and line position in the finance slice; `OPERATING_LINE_FROZEN`, `OVERDRAFT_DISTRESS` notices map to `get_lender_status` | Cash increases by the draw; NAV rises by cash and falls by the same liability (net 0) | `src/farmbench/tools/registry/finance.ts#borrow_operating_line`, `src/farmbench/engine/finance.ts#borrowOperatingLine` | source-verified |
| `request_credit` (`borrow_credit`) | `product`, `amountCents`/`amount`, `collateralId`, plus many common keys; rating/prime/etc. echoed as ignored | `finance-credit.ts` order 21.6, wrapped by `guardedFinanceCreditToolEntries`; no availability gate | `finance-credit.ts` 170-598 | Schedules a `credit_disbursement`; at disbursement `settleDueCreditDisbursements` calls `issueTermLoan` (cash debit / term_loan credit) | `interestAccrualNight` -> `settleDueCreditDisbursements` (`lending-night.ts` 90) | `state.scheduled` item, `programsState.funds` (`credit_<id>_rateBps`, `credit_request_seq`), optional pending pledge marker, commercial-denial marker; `assertLedger` requires term_loan ledger = sum of loan balances (`invariants.ts` 1262-1270) | `CREDIT_DISBURSED` notice; denial returns `CREDIT_DENIED` with `enablingTool`; `get_credit_status` reads the same underwriting | Disbursement credits cash and books an equal term-loan liability | `src/farmbench/tools/registry/finance-credit.ts#request_credit`, `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | source-verified |
| `request_emergency_micro` (`borrow_emergency`) | `amountCents`/`amount`, `dry_run` | `finance.ts` order 21.5; no availability gate (distress is checked in-handler) | `finance.ts` 527-632 | `requestEmergencyMicro` (`finance.ts` 741-829) -> `issueTermLoan` with `EMERG-MICRO-` prefix, 10-day due date, `principalCents`, `microInterestChargedThroughDay` | `accrueEmergencyMicroInterest` and `serviceDueTermLoans` (`lending-night.ts` 87-89) | Term loan record; sequence in `programsState.funds.emergency_micro_seq`; repaid marker `term_loan_repaid:<id>` | `emergencyMicroCreditObservation` in the finance slice, `defaultReceipt` when defaulted | Cash +500,000c max, term-loan liability equal; NAV net 0 | `src/farmbench/tools/registry/finance.ts#request_emergency_micro`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` | source-verified |

## Trace

### Operating line

1. **Exposed.** Registered once. The provider schema is the hand-written `schemaWithExtraArgs` union, so it
   carries `amountCents`, `amount`, `consent`, `dry_run` plus the migration vocabulary (committed artifact
   `docs/reference/tools/finance.json`).
2. **Reachable.** Phase M/A/E, no prerequisite. A fresh opening can borrow on morning 1.
3. **Executed.** `borrow_operating_line` checks two ceilings: the persisted package limit plus pledged headroom
   (`lenderLineLimitCents` + `pledgedCollateralHeadroomCents`), then the tier cap plus headroom
   (`finance.operatingLineCents` + headroom). Over-limit calls return `LOAN_LIMIT_EXCEEDED` with the observed
   numbers and `enablingTool: get_lender_status` and leave state unchanged. The engine repeats the tier check
   and throws `RangeError` if it is ever bypassed.
4. **Effective.** `borrowOperatingLine` posts a balanced cash/operating_loan entry and raises `debtCents`.
   `consent: true` is granted only from state: complete year-stamped package, zero open covenant breaches,
   rating not D, no collateral-sale marker. Without granted consent the borrow still succeeds but
   `withCovenantMarker` records `new_debt_without_consent:<year>`.
5. **Observable and recoverable.** The result reports `amountCents`, `consentRequested`, `consentGranted` and
   the persisted `limitCents` when present. Over-limit refusals are non-destructive. The observation shows
   cash/debt/line; the `no_new_debt` covenant is visible through `get_lender_status`.
6. **Settled and durable.** Debt and cash survive the tick; the cash/ledger identity is enforced at every
   boundary.
7. **Repeatable.** No once-limit on draws (only the line ceiling). A second draw works.

### Term credit

1. **Exposed.** Registered once. `product` must be one of `equipment_term`, `government_direct`,
   `government_direct_ownership`, `government_guaranteed`, `storage_facility`, `dealer_financing`,
   `supplier_credit`; `operating_line` and `emergency_micro` redirect to their own tools.
2. **Reachable.** Phase M/A/E, no prerequisite.
3. **Executed.** `ratingRaw` comes from persisted applications; `primePct` is `DEFAULT_PRIME_PCT` (8);
   `amountCents` is caller-chosen but capped by `creditProductCapCents`; one pending disbursement per product;
   scheduled disbursement id is `CRD-<year>-<day>-<seq>` with a persisted monotonic sequence.
4. **Effective.** `creditDecision` reads persisted rating and documents. Rating/prime/`cashFlowProjectionFiled`
   overrides are ignored and echoed in `ignoredArgs`; only `amountCents` (capped) and `product` (validated)
   come from the caller. A denied commercial request records `commercial_denial:<product>`, the marker that
   unlocks government direct.
5. **Observable and recoverable.** Approvals disclose rate, lag, disbursement date and the loan id prefix;
   denials disclose the reason, `enablingTool` (mapped by `creditDenialEnablingTool`), the commercial screen
   and the FSA fallback product. `LEAD_TIME_EXCEEDS_HORIZON` refuses an application whose disbursement would
   land after the crop-year cutoff.
6. **Settled and durable.** Disbursement is a scheduled item settled exactly on its due day by
   `settleDueCreditDisbursements`; the loan is persisted with the stored rate. `hasPendingCreditDisbursement`
   prevents double-minting a second loan for one product.
7. **Repeatable.** Sequence and per-product pending checks allow a later request after settlement.

### Emergency micro

1. **Exposed.** Registered once; `amountCents`/`amount` are in the exported schema.
2. **Reachable.** Only in distress: `emergencyMicroDistressReason` returns `NEGATIVE_CASH`, `LOAN_DEFAULT`,
   `MANDATORY_PAYMENT_FAILURE`, `INSOLVENT`, or `AT_CREDIT_LIMIT` (debt at line and cash below 10% of it).
   Otherwise `NOT_ELIGIBLE` with `enablingTool: get_insolvency_status`.
3. **Executed.** Draw is capped at `EMERGENCY_MICRO_LOAN_CAP_CENTS` (500,000c), one open micro loan at a time,
   due in `EMERGENCY_MICRO_PERIOD_DAYS` (10) days with year wrap. The flat `EMERGENCY_MICRO_PERIOD_PCT` (8%)
   charge accrues once per 10-day period, not nightly; the annual equivalent is published as about 292%.
4. **Effective.** `issueTermLoan` posts the real cash/liability pair; `microInterestChargedThroughDay`
   prevents same-period compounding.
5. **Observable and recoverable.** `emergencyMicroCreditObservation` publishes the cap, period terms, distress
   reason and open loans; repayment is `repay_term_loan`.
6. **Settled and durable.** Charges capitalize into the loan balance under the same `term_loan` ledger
   authority.
7. **Repeatable.** After repayment the sequence allocator never reuses an id.

## Findings

**LM-04 (High) - published down payments are not collected or checked.**
`request_credit` tells the agent a storage-facility loan requires
`requiredDownPaymentCents = amountCents * STORAGE_FACILITY_DOWN_PAYMENT_PCT` (15%) (`finance-credit.ts`
587-593), and passes `downPaymentPct: STORAGE_FACILITY_DOWN_PAYMENT_PCT * 100` into underwriting
unconditionally (`finance-credit.ts` 306) - even when the caller supplied nothing. But `creditDecision`
(`credit.ts` 385-484) and `creditProductAvailable` (779-810) never read `downPaymentPct`, and no ledger
posting collects the down payment. The same is true of the catalog's 20% equipment-term down payment
(`CALIBRATED_LENDERS.equipmentTerm.downPaymentPct`, `calibrated-finance.ts` 517-524) and of `buy_machine`
with `financed: true` (`machinery.ts` 1071-1145), which issues a full-cost term loan. The loan therefore
finances 100% while the response says 15% is required. Fix: charge the down payment (cash debit) at request or
disbursement and gate on it in `creditDecision`; derive it from state, not from a caller key. Regression:
(positive) a storage request with less than 15% of the amount in cash is refused `INSUFFICIENT_FUNDS`;
(negative) a request at exactly the down payment settles and the term-loan principal equals amount minus the
down payment.

**LM-13 (Medium) - pledged grain is counted in both the borrowing base and the draw headroom.**
`eligibleCollateralFromState` counts every stored lot with a warehouse receipt at `lot.valueCents`
(`lender.ts` 237-311), regardless of pledge. `borrow_operating_line` then adds
`pledgedCollateralHeadroomCents` (60% of the same lot value) to the persisted line limit
(`finance.ts` 388-432, `credit.ts` 962-1011). With a filed limit based on a 2,000,000c base that includes
1,000,000c of pledged grain, the effective ceiling is 2,000,000 + 600,000 = 2,600,000c - a 120% advance on the
pledged grain. Fix: subtract pledged collateral from the base before adding headroom (or add headroom only
above the tier cap). Regression: (positive) pledging grain must not raise the sum of base-derived limit plus
headroom above 60% of eligible collateral; (negative) unpledged grain still raises the base.

**LM-14 (Low) - `borrow_operating_line` advertises `amount` but reads only `amountCents`.**
The exported schema and the required-alternative `allOf` admit `amount`
(`REQUIRED_TOOL_ARGS` in `registry.ts` 578), but the handler reads `numberArg(input, 'amountCents', 0)` only
(`finance.ts` 378). A call with `amount: 100000` passes the boundary and fails `INVALID_AMOUNT` from the
engine's positive-integer guard. Fix: read `amountCents ?? amount` or add `amount` to `TOOL_ARG_ALIASES`.
Regression: (positive) `{amount: 100000}` posts a 100,000c draw; (negative) `{amount: -1}` is refused
`VALIDATION_ERROR`.

**LM-23 (Low) - a successful unconsented draw records a covenant breach without saying so.**
`borrow_operating_line` returns `OK` with `consentGranted: false` but no marker field; the
`new_debt_without_consent:<year>` marker only surfaces later through `get_lender_status`. Fix: add
`covenantMarkerRecorded` (and its enabling tool `get_lender_status`) to the success payload. Regression:
(positive) a draw without consent reports the marker; (negative) a consented draw reports none.

**LM-16 (Low) - the status quote's processing lag can differ from the actual disbursement lag.**
`get_credit_status` computes `processingLagDays = creditProcessingLagDays(product, rating)` and
`nextApplicationDay` from it (`finance.ts` 1399-1409, 1477-1489), while `request_credit` for rating A uses the
3-day decision lag (`credit.ts` 475-483). An A-rated equipment request is quoted 7 days but schedules 3. Fix:
derive the status lag from the same `creditDecision` path. Regression: (positive) status lag equals the
scheduled disbursement lag for every rating/product pair; (negative) a C-rated request still shows the
product's base lag.

**LM-08 (Medium) - `get_credit_status` derives different prerequisites than `request_credit`.**
In the non-what-if branch, `get_credit_status` leaves `newStorage`, `promotionalRateOffered` and
`downPaymentPct` at their defaults and never computes a supplier hold (`finance.ts` 1312-1358); in what-if mode
they are false unless the caller passes them. `request_credit` derives `newStorage` from the applications seam
or existing storage-like structures (267-274), `promotionalRateOffered` from applications (272), and
`supplierHold` from applications (280-283). So a what-if on `storage_facility` reports
`NEW_STORAGE_REQUIRED` while `request_credit` would approve it on the canonical opening state (which has
`grain_bin_hopper`), and a what-if on `supplier_credit` reports it available while `request_credit` would
refuse `SUPPLIER_HOLD`. The amount used for the default decision is also `pendingCents` or the borrowing base
(1306-1309), which is 0 at opening. The `enablingTool` is hard-coded to `request_credit` even when the
availability reason is `FILING_REQUIRED` or `NEW_STORAGE_REQUIRED`. Fix: extract one state-derived
prerequisite builder shared by both handlers and map each availability reason to its real enabling tool.
Regression: (positive) for every product, status `availabilityReason` equals the request refusal on the same
state; (negative) a what-if override never changes the recorded fields.
