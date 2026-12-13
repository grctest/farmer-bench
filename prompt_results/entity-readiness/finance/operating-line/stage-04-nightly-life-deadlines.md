# Stage 4 - Nightly life and deadlines

Verdict: **Partial** (source-verified). Interest accrues every Night, the line rolls over on day 275 with an explicit freeze path, and covenant checks run on day 306. The freeze path is non-destructive but there is no distinct agent-facing deadline alert for the rollover day.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Nightly interest | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` -> `src/farmbench/engine/finance.ts#accrueInterest`, `#accrueTermLoanInterest`, `#accrueEmergencyMicroInterest` | source-verified | Pass |
| Negative cash covered by the line | `interestAccrualNight` draws `min(-cash, available)` |
| Rollover day 275 | `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY = 275`; `#rolloverOperatingLine` | source-verified | Pass |
| Failed rollover freezes the line and notices | `rolloverOperatingLine` sets `operatingLineCents = min(line, debt)` and posts `OPERATING_LINE_FROZEN` with the decision reason | source-verified | Pass |
| Missed deadline is non-destructive | freeze reduces capacity; no cash is seized and repayment remains possible | source-verified | Pass |
| Rollover is observable before day 275 | `get_credit_status.operatingLine.rolloverDay` publishes 275; no countdown/alert | source-verified | **Partial** |
| Overdraft distress | `src/farmbench/engine/credit.ts#applyOverdraftDistress` after 3 negative days at the line, fee once per crop year | source-verified | Pass |

## Trace

Night order (`src/farmbench/engine/finance-system.ts#createFinanceSystem`) -> `interestAccrualNight` -> `covenantsNight` (`checkLenderCovenants`, `rolloverOperatingLine`, `applyOverdraftDistress`) -> notices -> observation.

## Findings

- `OL-3` (Low): no day-275 deadline alert; the agent must read `rolloverDay` from status.
