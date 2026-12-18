# Stage 3 - Best time to engage

**Contract:** the review window is day 1-30; `lenderReviewWindowOpen` must be live so a complete package filed inside it earns full terms, and the day-275 operating-line due and day-306 covenant check must be predictable and observable. Best practice is to file a complete package early; the agent must be able to see the window, the six documents and the deadlines before committing.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Window is live | `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` (lines 128-136): day 1-30 **or** day >= 275 (`OPERATING_LINE_DUE_DAY`); called by `file_lender_package` (line 689) and `get_lender_status` (line 1666) | source-verified |
| Complete in-window filing earns full (unpenalized) terms | `operatingLineLimit` returns spread 0 and limit 100% of `min(tierCap, borrowingBase)` when complete and in-window | source-verified |
| Incomplete filing costs 80% limit and +1 pt | `INCOMPLETE_PACKAGE_LIMIT_PCT = 0.8`, `INCOMPLETE_PACKAGE_SPREAD_PTS = 1`; persisted by `file_lender_package` | source-verified |
| Filing outside the window still mutates terms | `file_lender_package` has no day refusal; out of window it persists an 80%-limit/1-pt spread and the year-stamped documents | source-verified |
| Window is observable | `get_lender_status` publishes `reviewWindowOpen`; `src/farmbench/engine/observe-alerts.ts` publishes `lender_review_window` due day 30, `lender_operating_line_due` day 275 and `lender_covenant_check` day 306 (lines 1061-1084) | source-verified |
| Six documents are discoverable | `get_lender_status.package.missing` lists all six from `LENDER_PACKAGE_DOCUMENTS` before any filing; `file_lender_package` input documents array | source-verified |
| Deadlines are predictable | due day constants 30 / 275 / 306 / cure 313; `get_upcoming_obligations` adds `line_due`/`covenant_check` only when term loans exist (`finance.ts` lines 273-280) | source-verified |
| Early filing is safe | at the canonical opening, `borrowingBaseFromState` is 0 (leased land, untagged herd, no prepaid inputs, no insured crops, no warehouse receipts), so a complete filing persists `lender_line_limit = 0` and `borrow_operating_line` refuses every positive draw | source-verified arithmetic |

Arithmetic (source-derived): `operatingLineLimit(5_000_000, 0, complete)` = `round(min(5_000_000, 0) * 1.0)` = 0 cents. The opening operating line is 5,000,000 cents (`src/farmbench/engine/scenario.ts:82-83`).

## Trace

- **Public tool/action and exact schema:** `file_lender_package` (`documents: string[]`, optional `projectionArtifactId: string`, year-stamped markers); `get_lender_status` (`whatIf` family); `borrow_operating_line` (`amountCents|amount`, `consent`).
- **Registration and availability predicate:** unconditional, phase `M/A/E`.
- **Handler:** `finance-credit.ts#file_lender_package`, `finance.ts#get_lender_status`.
- **Engine mutation:** `operatingLineLimit` writes `lender_line_limit:<year>:cents` and `lender_line_spread:<year>:pts` into `programsState.funds`; `borrow_operating_line` enforces the limit.
- **Scheduler/Night caller:** `covenantsNight` evaluates covenants day 275 and from day 306; `rolloverOperatingLine` at day 275.
- **Persisted state and invariants:** `programsState.funds`/`applications`; `assertProgramsState` bounds the marker years and cure day.
- **Observation/alert:** `lender_review_window`, `lender_operating_line_due`, `lender_covenant_check`, `get_lender_status.reviewWindowOpen`, `lenderObservation`.
- **Ledger/NAV settlement:** none at filing; spread later prices interest.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#lenderReviewWindowOpen`, `#operatingLineLimit`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

The clock is live and observable, and the window really changes persisted terms. Two things break the "best practice" claim:

1. On the canonical opening farm the borrowing base is zero, so an early complete filing sets the draw ceiling to zero. The status readout then shows `lineLimit.limitCents = 0` even though the farm could have drawn 5,000,000 cents before filing. Filing early is only beneficial after the farm has built eligible collateral (owned land equity, insured growing crops, prepaid inputs, tagged livestock or receipted grain).
2. A filing on days 31-274 is outside the window but still records a complete package, and the day-275 rollover reads only package completeness - not the window or the persisted `lender_filed_day`. The window is therefore not a hard gate for rollover.

The second review window (day 275 onward) is real and is the only window in which a farm with collateral can file and still roll the line in the same day.

## Findings

- LEND-05 (early complete filing can zero the line), LEND-08 (window not enforced at rollover).
