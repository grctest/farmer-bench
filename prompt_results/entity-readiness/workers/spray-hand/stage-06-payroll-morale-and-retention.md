# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Wages post once via Night→`pay_payroll`; morale/reliability/retention live; rehiring does not silently duplicate certs.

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
| `moraleBand`/`resignationRisk` | `engine/crew-morale.ts:6,13` | source-verified |
| `hireMarketCandidate` fresh identity | `engine/labour-management.ts:717` | source-verified |

## Full trace

- **Handler.** Night ages bill; pay tool posts cash. _[source-verified]_

## Consequence

No hidden per-diem-style cost found; two-phase settlement caveat SH-05.
