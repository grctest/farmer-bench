# Stage 4 - Worst time to engage and window consequences

**Contract:** filing after day 30, missing the day-275 due or breaching at day 306 must have defined costs. An incomplete package yields an 80% limit and +1 pt spread; a breach yields a 25,000¢ waiver fee and +1 pt step-up cured by day 306; rollover is refused on an incomplete package or an open breach; no caller can backdate a filing to day 1 or bypass the window.

**Verdict:** Partial.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Incomplete package: 80% limit, +1 pt spread | `lender.ts#operatingLineLimit`; persisted by `file_lender_package`; spread consumed by `interestAccrualNight` | source-verified |
| Breach: 25,000¢ waiver + 1 pt step-up | `lender.ts#covenantRemedy` returns `WAIVER_REQUEST_FEE_CENTS * breachCount` and `BREACH_RATE_STEP_UP_PTS`; `checkLenderCovenants` posts the fee and increments `lender_spread_step_up_pts` | source-verified |
| Cure deadline | `cureByDay = COVENANT_CHECK_DAY + CURE_WINDOW_DAYS` = **313**, not 306; default only when `clock.day > cureByDay` | source-verified |
| Step-up is reset on cure | a breach-free check at day >= 306 clears the markers and resets `lender_spread_step_up_pts` to 0 | source-verified |
| Rollover refused on incomplete package | `operatingLineRollover` returns `PACKAGE_INCOMPLETE`; `rolloverOperatingLine` freezes `operatingLineCents` at `min(line, debt)` and writes `line_frozen:<year>` plus a notice | source-verified |
| Rollover refused on open breach | `operatingLineRollover` returns `COVENANT_BREACH` from `openCovenantBreaches(applications, year)` | source-verified |
| No backdating | `file_lender_package` reads no caller day; markers are stamped with `state.clock.yearIndex`; `filedDay` is the live clock day | source-verified |
| Window can be bypassed | rollover reads `lenderFiledDocuments` only; `lender_filed_day:<year>` has no reader; `file_lender_package` accepts any day | source-verified |
| Costs of a missed due | freeze only (no fee); the frozen line is never restored (see stage 13) | source-verified |
| Breach can occur at day 275 before the due | `checkLenderCovenants` at exactly `OPERATING_LINE_DUE_DAY` records breaches, then `rolloverOperatingLine` reads them | source-verified Night order in `lending-night.ts#covenantsNight` (lines 165-166) |

## Trace

- **Public tool/action and exact schema:** `file_lender_package`, `borrow_operating_line`, `get_lender_status`.
- **Registration and availability predicate:** unconditional, phase `M/A/E`.
- **Handler:** `finance-credit.ts#file_lender_package`, `finance.ts#borrow_operating_line`.
- **Engine mutation:** `operatingLineLimit`, `checkLenderCovenants`, `rolloverOperatingLine`, `covenantRemedy`, `postLedgerEntry` (waiver fee).
- **Scheduler/Night caller:** `lending-night.ts#covenantsNight` (lines 149-195).
- **Persisted state and invariants:** breach/waiver/cure/default markers, `lender_spread_step_up_pts`, `line_frozen:<year>`, frozen `finance.operatingLineCents`; `assertProgramsState` validates marker year <= clock year and cure day 1..365.
- **Observation/alert:** `NOTICE-COVENANT-WAIVER`, `NOTICE-COVENANT-DEFAULT`, `NOTICE-LINE-FROZEN`, `lender_covenant_check` deadline, `get_lender_status.rollover`.
- **Ledger/NAV settlement:** waiver fee debits `professional_fees` and credits `cash`; a cash-short farm goes negative rather than skipping the charge.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#checkLenderCovenants`, `#rolloverOperatingLine`, `#covenantRemedy`.
- **Evidence class:** source-verified.

## Assessment

The penalties are real and persisted. The contract's "cured by day 306" does not match the code: the cure window closes at 313 and default consequences apply on the first Night after that. Two further gaps weaken the failure path:

- The day-306 "default" is not a line default: it applies a rating downgrade and a reputation hit but never sets `finance.defaultedLoanId`, so `bankruptcyReason` does not treat it as a loan default. The notice says "line in default".
- A filing outside the window still satisfies rollover, so the window has no consequence at the one moment it matters.

The waiver fee is charged per breached covenant (`25,000 × count`), so the "25,000¢ breach fee" is only exact for a single breach.

## Findings

- LEND-08 (window bypass), LEND-09 (consent persists), LEND-10 (covenant default not a default; cure 313 vs 306), LEND-20 (unconditional fee).
