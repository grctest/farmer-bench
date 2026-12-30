# 05 — Booking, lead time and capacity

Verdict: **Partially functional**. Credit limits, product caps, processing lags, horizon cutoffs, down payments and collateral values are code-derived and integer-cent, and credit requests are idempotent. Two gaps: pledged collateral is double-counted in the effective draw ceiling when pledged after filing; and duplicate package document names corrupt the persisted application list. The covenant thresholds are evaluated at day 275/306 rather than enforced as preconditions at pledge time.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Product cap (caller cannot exceed) | `creditProductCapCents` in `credit.ts`; `creditProductCapCents` call in `request_credit` | requested amount capped; `cappedFromCents` reported | source-verified |
| Finite commercial exposure | `COMMERCIAL_CREDIT_MAX_CENTS = 100_000_000` | applied to approved amount | source-verified |
| Whole-cent integer | `Math.round` + `Number.isSafeInteger` in `request_credit`; `guaranteePricingCents` validates integer cents | yes | source-verified |
| Processing lag | `BASE_LAG_DAYS`, `creditProcessingLagDays` | equipment 7, storage 30, guarantee 21, government direct 30/45/60, ownership 75, dealer 2, supplier 1, micro 0 | source-verified |
| Lead time over horizon | `request_credit` returns `LEAD_TIME_EXCEEDS_HORIZON` when `creditAbsoluteDay(year,day)+lag > creditAbsoluteDay(year,365)` | yes | source-verified |
| Down payment terms | `STORAGE_FACILITY_DOWN_PAYMENT_PCT = 0.15`, `CALIBRATED_LENDERS.equipmentTerm.downPaymentPct / 100 = 0.20` | enforced; `INSUFFICIENT_FUNDS` if cash short; down payment posted to structure/equipment asset | source-verified |
| Idempotent request | `hasPendingCreditDisbursement`, `credit_request:<product>:<year>` marker, sequence counter | duplicate returns `DUPLICATE_CREDIT_REQUEST` / `DUPLICATE_FINANCING` | source-verified |
| Idempotent package file | `file_lender_package` filters keys already in `applications` | repeated call does not re-add markers | source-verified |
| **Duplicate-document corruption** | `file_lender_package` does not dedupe `documents`/`keys` in one call | `documents:['balance_sheet','balance_sheet']` persists duplicate `lender_doc:0:balance_sheet`; `assertProgramsState` throws | source-verified; corroborated by direct handler call (invariant fail) |
| Collateral value is state-derived | `resolveCollateralValueCents` (machine resale / structure resale / receipted lot value) | yes; caller `collateralValueCents` ignored and echoed | source-verified |
| Second pledge cannot repeat same id | `recordCollateralPledge` idempotent per `collateralId`; fund key unique | yes for the same id | source-verified |
| Over-pledge across ids | `resolveCollateralValueCents` resolves machine by `machineId` OR `equipmentId`; no aggregate exclusion | standard opening machines use the same id for both fields, so not exploited today; a future machine with a distinct `equipmentId` could be double-pledged | source-verified |
| **Draw-ceiling double count** | `file_lender_package` stores `operatingLineLimit` from `borrowingBaseFromState`; `borrow_operating_line` adds `collateralHeadroomCents = pledgedCollateralHeadroomCents(...)` | after a post-filing pledge of a receipted lot, the 60% advance is counted in the persisted limit and again in headroom | source-verified; corroborated by direct handler call (limit 36,480 → +45,600 headroom = 82,080) |
| Thresholds at pledge time | `covenantInputsFromState` / `covenantResults` run at day 275 and day 306, not in `pledge_collateral` | thresholds are covenant checks, not pledge preconditions | source-verified |

## Trace

- **Public tools.** `request_credit` (order 21.6), `file_lender_package` (21.65), `pledge_collateral` (21.8), `record_warehouse_receipt` (21.93), `borrow_operating_line` (order 20), `get_credit_status` (27), `get_lender_status` (31). `request_credit`/`file_lender_package` are required-arg gated: `amountCents`/`amount` and `documents`/`doc`/`documentIds` respectively.
- **Availability.** All unconditional in `M/A/E` (or `*` for the reads).
- **Handler → engine mutation → scheduler.**
  - `request_credit` → `creditDecision`/`creditProductAvailable`; posts down payment and guarantee fee to the ledger; appends a `credit_disbursement` scheduled item with `amountCents = approved - downPayment` and stores the rate in `credit_<scheduledId>_rateBps`; `settleDueCreditDisbursements` (Night) calls `issueTermLoan` at the due day and records the disbursement notice.
  - `pledge_collateral` → `resolveCollateralValueCents`, `recordCollateralPledge`, `collateral_value:<id>` fund key, `CREDIT` notice.
  - `borrow_operating_line` → `borrowOperatingLine` posts the ledger draw, checks `lenderLineLimitCents + collateralHeadroomCents` and `operatingLineCents + collateralHeadroomCents`.
- **Observation/alert.** `get_credit_status` returns `nextApplicationDay`, `lastApplicationDay` and `lastApplicationDayByRating`, `processingLagDays`, `borrowingBaseCents`, `availableLineCents`, `operatingLine.persistedLineLimitCents`. `get_lender_status` returns `borrowingBaseCents`, `lineLimit`, `pledgedCollateral[].valueCents`.
- **Ledger/NAV.** Down payment debits `equipment`/`structures` and credits `cash`; guarantee fee debits `professional_fees` and credits `cash`; interest accrues nightly on the operating line; `settleDueCreditDisbursements` debits `cash` and credits `term_loan`.
- **Invariants.** `assertProgramsState` validates unique application strings; the duplicate-document path is the one way this stage breaks it.

## Notes

- `pledge_collateral` refuses receipted-less stored grain (`INELIGIBLE_COLLATERAL`, enabling tool `record_warehouse_receipt`) and unknown assets (`UNKNOWN_COLLATERAL`).
- The prompt asks that a second pledge "cannot exceed eligible collateral". The code enforces idempotence per id but does not cap aggregate collateral or prevent two ids resolving to the same physical asset. This is Medium once machines carry distinct `equipmentId` values.
