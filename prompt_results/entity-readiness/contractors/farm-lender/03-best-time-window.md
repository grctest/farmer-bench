# 03 — Best time to engage (review window, package, deadlines)

Verdict: **Partially functional**. The day 1–30 review window is live and observable, and a complete package filed inside it does recompute full terms. However, in the benchmark season (yearIndex 0) the six-document package can never be complete because `prior_year_tax_return` cannot resolve until year 1, so the intended "file a complete package early for full terms" path is unreachable. The six document names are also not published by any read tool or schema.

## Evidence matrix

| Check | Symbol / source | Result | Evidence |
|---|---|---|---|
| Review window constants | `lender.ts` `REVIEW_WINDOW_OPEN_DAY = 1`, `REVIEW_WINDOW_CLOSE_DAY = 30` | present | source-verified |
| Window live test | `lender.ts#lenderReviewWindowOpen` | true for days 1–30 and day ≥ 275 (second review window) | source-verified |
| Window consumed by filing | `finance-credit.ts#file_lender_package` | `inReviewWindow = lenderReviewWindowOpen(state.clock.day)`; non-window filing applies incomplete terms | source-verified |
| Window consumed by rollover | `lender.ts#rolloverOperatingLine` | `filedInWindow = typeof filedDay === 'number' && Number.isSafeInteger(filedDay) && lenderReviewWindowOpen(filedDay)` | source-verified |
| Six documents enforced | `lender.ts#LENDER_PACKAGE_DOCUMENTS`, `lenderPackageStatus` | six names; missing returns list | source-verified |
| Document evidence is real | `finance-credit.ts#lenderDocumentEvidence` | ledger, prior tax marker, policies, leases, crop plans; projection artifact via accountant | source-verified |
| **Year-0 completeness** | `lenderDocumentEvidence` `prior_year_tax_return` branch: `if (yearIndex < 1) return { enablingTool: 'advance_one_day' }` | no complete package possible in year 0 (standard opening is yearIndex 0) | source-verified; corroborated by direct handler call returning `packageComplete:false`, `missingEvidence` includes `prior_year_tax_return` |
| Deadlines observable | `observe-alerts.ts` `dayDeadline('lender:review', …)`; `get_upcoming_obligations` (`line_due`, `covenant_check`); `get_lender_status` (`rollover.dueDay`, `nextCovenantCheckDay`) | yes | source-verified |
| Document names observable | `get_lender_status` response; `file_lender_package` schema | **not** published; schema is `{type:'array', items:{type:'string'}}` | source-verified |
| Backdating blocked | `file_lender_package` writes `lender_filed_day:<year>` from `state.clock.day`; no caller day arg | yes | source-verified |

## Trace

- **Public tool.** `get_lender_status` (order 31, phase `*`), `file_lender_package` (order 21.65, phase `M/A/E`), `get_upcoming_obligations` (order 26, phase `*`).
- **Availability.** Unconditional in `availableToolsForState`; all are visible in the standard morning phase.
- **Handler.**
  - `get_lender_status` returns `reviewWindowOpen`, `package`, `filedDocuments`, `lineLimit`, `persistedLineLimitCents`, `persistedSpreadPts`, `rollover`, `nextCovenantCheckDay`.
  - `file_lender_package` resolves the six documents and persists `lender_doc:<year>:<doc>` plus `lender_filed_day:<year>`.
- **Engine mutation.** `programsState.applications` and `programsState.funds` (limit/spread/filed day). No change to `finance` or `ledger` on filing; no interest or fee is charged for filing.
- **Scheduler/Night.** `covenantsNight` calls `rolloverOperatingLine` only on day 275; `checkLenderCovenants` records breaches on day 275 and prices them from day 306. `settleDueCreditDisbursements` runs nightly.
- **Observation/alert.** `lender:review` deadline (`file_lender_package` enabling tool) at day 30; `lender:line` at day 275; `lender:covenant` at day 306. `lenderObservation` is only present when there is pledged collateral, a breach or a default.
- **Ledger/NAV.** No posting on filing. Terms only affect future draws/accruals.
- **Invariants.** `assertProgramsState` accepts the year-stamped document markers and `lender_cure_by` bounds.

## Source-derived arithmetic (year 0 standard opening)

- Starting `operatingLineCents` = 5,000,000¢; opening borrowing base (no receipted grain) = 0.
- `operatingLineLimit` floors an empty base at the tier cap, so an *incomplete* year-0 filing gives `limitCents = 4,000,000` (80%) and `spreadPts = 1`; standing band `WATCH`.
- Even with 5 of 6 documents (balance sheet, insurance proof, lease copies, crop plan, no projection), `packageComplete` stays false in year 0 because `prior_year_tax_return` requires `yearIndex >= 1` plus a `tax_filed:` marker.
- Effective consequence: an agent in a 365-day season cannot buy the advertised "complete package earns full terms" outcome. It is stuck at 80% limit and +1 pt spread for the year.

## Notes

- `lenderReviewWindowOpen` reopens at day 275 (documented in the comment as "the second review window opens"). This matches the docs but means a filing on days 275+ is also treated as in-window.
- The completeness blocker is a design/horizon mismatch: the correct fix is either (a) a first-year exemption/alternative evidence for `prior_year_tax_return`, or (b) explicitly documenting that year 0 is always incomplete and adjusting the prompt economics.
