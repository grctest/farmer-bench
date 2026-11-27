# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Pay settles once via Night → `pay_payroll`; penalty/premium quoted; per-diem is genuinely absent (no per-diem seam found).

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | payroll tools |
| Reachable | PASS | bill |
| Executed | PASS | settle |
| Effective | PARTIAL | quoted |
| Observable and recoverable | PASS | notice |
| Settled and durable | PARTIAL | cash via tool |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `settleWorkerPay` | `engine/labor.ts:169` | source-verified |
| `payrollPenaltyCents`/`workersCompPremiumCents` | `engine/labour-management.ts:776,792` | source-verified |
| No per-diem symbol in src | `grep across src/farmbench` | source-verified |

## Full trace

- **Handler.** Night ages bill; `pay_payroll` posts cash. _[source-verified]_

## Consequence

Per-diem absence confirmed; economic reconciliation uses explicit pay tool.
