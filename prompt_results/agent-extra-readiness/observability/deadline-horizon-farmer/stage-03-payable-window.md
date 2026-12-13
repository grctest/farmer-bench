# Stage 3 - Payable window

## Contract

The observation carries a short (about 3-day) payable window and should not
use it as the only horizon.

## What works (source-verified)

- `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS = 3` (line 34)
  is the short window applied to obligations and scheduled items when merging
  deadlines (`observe-views.ts:4462-4470`).
- The cash-flow view uses 14 days (`observe-views.ts:4627-4652`), and the
  obligations tools accept a caller horizon (`tools/registry/finance.ts:1056,
  1116`), so the 3-day slice is not the only horizon available to an agent.
- A critical cash wall raises a high-severity alert naming `project_cash_flow`
  (`observe-views.ts:4653-4663`).

## What is broken or missing

- **D-02 (Medium):** the 14-day cash flow excludes overdue payables
  (`obligations-night.ts:75-88`), so `runwayDays`, `critical` and
  `overdueCents` all ignore the most urgent amounts. A farm with a large
  overdue payable and little cash may not see `critical: true`.
- **D-03 (Medium):** `obligationDeadline` (`observe-alerts.ts:272-287`) pins
  obligations to the current year while `upcomingObligationItems` rolls them
  forward (`obligations-night.ts:127-142`); near year end the same record is
  "due next year" in `cashFlow` and "overdue by hundreds of days" in
  `deadlines`.
- **D-04 (Low):** the near-term merge has no lower bound on `daysUntil`
  (`observe-views.ts:4470`), unlike the named filter (`>= -7`, line 4459), so
  an unpaid item can persist in the list indefinitely with no cap on the
  deadline array.

## Evidence

| Claim | Source |
| --- | --- |
| 3-day window constant | `observe-views.ts:34,4462-4470` |
| 14-day cash flow | `observe-views.ts:4627-4652` |
| Critical alert | `observe-views.ts:4653-4663` |
| Overdue excluded | `obligations-night.ts:75-88` |
| Year disagreement | `observe-alerts.ts:272-287` vs `obligations-night.ts:127-142` |

Whether a payable is actionable within its window in a live run: **not
re-probed**.
