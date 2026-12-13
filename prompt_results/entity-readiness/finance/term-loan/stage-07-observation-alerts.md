# Stage 7 - Observation and alerts

Verdict: **Pass** (source-verified). Every loan's id, balance, rate and due date are published, along with the default marker and the next obligations.

## Evidence matrix

| Read | Evidence | Class |
| --- | --- | --- |
| Loan list with terms | `src/farmbench/tools/registry/finance.ts#get_credit_status` `termLoans` (id, balance, annualInterestBps, due year/day) | source-verified |
| Default state | `defaultedLoanId` in `get_credit_status` and `get_lender_status` (`enforcementActive`) | source-verified |
| Next payment/deadline | `nextDue` from `upcomingObligationItems`; `get_upcoming_obligations` names loan deadlines with enabling tools | source-verified |
| Collateral status | `get_lender_status` pledged ids, payoff-ready and released ids | source-verified |
| Next enabling tool | `enablingTool: 'request_credit'`; refusals name `get_credit_status`/`get_lender_status` | source-verified |
| Observation block | `src/farmbench/engine/observe.ts#buildObservation` finance section (debt/line and deltas) | source-verified |

## Trace

Persisted `termLoans` -> status projections; read-only.

## Gaps

None. The due date is visible before it arrives through the obligation wall.
