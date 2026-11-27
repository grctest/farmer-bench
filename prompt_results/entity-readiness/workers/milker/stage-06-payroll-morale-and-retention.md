# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Pay settles into `wagesPayableCents` at Night and cash via `pay_payroll`; no milker band; resignation/morale live.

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
| No separate milker wage band; pay from hired role band | `catalog/data/labour/labour.json; labor.ts:169` | source-verified |
| `moraleBand`/`resignationRisk` | `engine/crew-morale.ts:6,13` | source-verified |
| `settleWorkerPay` | `engine/labor.ts:169` | source-verified |

## Full trace

- **Handler.** Night ages bill; `pay_payroll` posts cash. _[source-verified]_

## Consequence

Quit on a milking day leaves work orders recoverable (non-destructive binding).
