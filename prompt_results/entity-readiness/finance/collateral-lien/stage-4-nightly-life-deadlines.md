# Stage 4 - Nightly life and deadlines

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Night chain

`src/farmbench/engine/finance/lending-night.ts#covenantsNight` runs in the finance Night
composer (`finance-system.ts#createFinanceSystem`) and calls:

- `checkLenderCovenants(state, clock, computeNav(next).total)` from day 306;
- `rolloverOperatingLine(state, clock)` on day 275;
- interest accrual, settlement sweeps, overdraft distress, negative-cash/insolvent day
  counters and failure-candidate promotion.

## Covenant lifecycle

- Before day 306: no-op.
- From day 306: evaluate the seven covenants. Prior-year breach markers are dropped each pass.
- On breach: post a waiver-request fee (25,000c per remedy), add waiver markers, set a cure
  deadline `COVENANT_CHECK_DAY + CURE_WINDOW_DAYS` (313), raise the line spread step-up.
- Past the cure day with an uncured breach: `covenant_default:<year>`, `COVENANT_DEFAULT`
  notice, `defaultedLoanId`, and `recordLoanDefaultConsequences` (reputation and failure
  path).
- A clean record clears the breach markers and the spread step-up.

## Line rollover

Day 275: if the package is incomplete or breaches are open, the line freezes at current debt
with an `OPERATING_LINE_FROZEN` notice and a reason; otherwise it rolls.

## Deadlines

- Covenant check day 306, cure day 313 (`nextCovenantCheckDay` in the lender readout).
- Review window 1-30 and from day 275.
- Operating line due day 275.
- Payables/deadlines are surfaced by `upcomingObligationItems` and the finance deadline lines
  (`finance.ts` adds `line_due`, `covenant_check`, `loan_due`, `futures_expiry`,
  `contract_delivery`, `contract_appeal`).

## Missed-deadline path

Non-destructive: the fee and markers are persisted, the breach is visible, and default
consequences are recorded rather than throwing. The waiver fee is posted without a cash
check, so cash may go negative (accepted overdraft accounting, not a crash).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Night pass runs the covenant check | `finance/lending-night.ts#covenantsNight` | source-verified |
| Cure window is 7 days | `CURE_WINDOW_DAYS`; `checkLenderCovenants` | source-verified |
| Rollover freezes on incomplete package/breach | `rolloverOperatingLine`; `operatingLineRollover` | source-verified |
| Deadlines are surfaced | `registry/finance.ts` deadline lines | source-verified |

## Verdict

Fully functional: the annual covenant/rollover lifecycle has a live Night caller, specific
deadlines and a persisted, non-throwing missed-deadline path.
