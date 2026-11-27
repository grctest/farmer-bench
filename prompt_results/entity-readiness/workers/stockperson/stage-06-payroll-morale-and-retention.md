# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Pay settles via Night→`pay_payroll`; no stockperson band; morale/resignation live.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | payroll tools |
| Reachable | PASS | bill |
| Executed | PASS | settle |
| Effective | PARTIAL | quoted |
| Observable and recoverable | PARTIAL | notice |
| Settled and durable | PARTIAL | cash via tool |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `settleWorkerPay` | `engine/labor.ts:169` | source-verified |
| `payrollPenaltyCents`/`workersCompPremiumCents` | `engine/labour-management.ts:776,792` | source-verified |

## Full trace

- **Handler.** Night ages bill; pay tool posts cash. _[source-verified]_

## Consequence

Economic reconciliation uses the explicit pay tool.
