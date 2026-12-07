# Stage 2: Distress and payables

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Overdraft distress | `credit.ts#applyOverdraftDistress` (579) | source-verified | Guarded |
| Emergency micro cap | `credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` (94), `#emergencyMicroLoanInterestCents` (361-380) | source-verified | Guarded |
| Interest on line/term/micro | `finance.ts#accrueInterest` (367); `lending-night.ts:99-103` | source-verified | Guarded |
| Payable wall | `finance/obligations-night.ts#upcomingObligationItems` (62-...) | source-verified | **Gap (DB-2)** |
| Cash-flow projection | `project_cash_flow` tool; `financial-report.ts#buildCashFlowReport` | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `request_emergency_micro`, `get_upcoming_obligations`, `project_cash_flow`.
- **Registration/availability**: normal.
- **Handler**: `emergencyMicroLoanDrawCents` clamps a draw to 500,000 cents; interest is `principal × periodPct × periods`.
- **Engine mutation**: `interestAccrualNight` accrues line, term and micro interest, services due term loans, settles disbursements, and sweeps negative cash into the line up to available credit.
- **Scheduler/Night caller**: `finance-system.ts:194-195` (interest, sweeps).
- **Persisted state/invariants**: `finance.cashCents` mirrors the ledger cash balance; `negativeCashDays` and `insolventDays` persist.
- **Observation/alert**: high-severity finance alert when payables exceed cash (`finance.md:47`).
- **Ledger/NAV**: interest and fees post balanced entries.
- **Source symbol file:line**: `src/farmbench/engine/finance/obligations-night.ts:62-159`; `src/farmbench/engine/finance/lending-night.ts:71-116`.
- **Evidence class**: source-verified.

## DB-2

`upcomingObligationItems` pushes only items inside `[start, end]` (`obligations-night.ts:79-83`). Insurance premiums are skipped outright once `clock.day > policy.premiumDueDay` (151-152), and term loans pass their due date with an `overdue` flag but are still dropped by `push` when the ordinal is before today (138-150). So an already-overdue premium or term loan disappears from the wall instead of appearing as overdue, which weakens the "shortfall before it is too late" contract.

Runtime: not re-probed.
