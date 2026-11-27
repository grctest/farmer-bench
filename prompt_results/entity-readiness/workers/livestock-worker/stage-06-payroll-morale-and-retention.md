# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Night pay and comp premium are quoted, cash settles only via `pay_payroll`; morale/resignation are live but apparent in observation only partially.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | payroll tools |
| Reachable | PASS | unpaid bill |
| Executed | PASS | settle once |
| Effective | PARTIAL | quoted not posted |
| Observable and recoverable | PARTIAL | notice present |
| Settled and durable | PARTIAL | cash via tool |
| Repeatable and economical | PASS | overdue persists |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `settleWorkerPay` withholds on failed review | `src/farmbench/engine/labor.ts:169` | source-verified |
| `payrollPenaltyCents`/`workersCompPremiumCents` quoted | `src/farmbench/engine/labor-system.ts:1193` | source-verified |
| `moraleBand`/`resignationRisk` live | `src/farmbench/engine/crew-morale.ts:6,13` | source-verified |

## Full trace

- **Public tool + schema.** `pay_payroll`, `set_workers_comp`. _[source-verified]_
- **Handler.** Night ages bill and quotes penalty; `pay_payroll` posts cash. _[source-verified]_
- **Observation.** `PAYROLL_NOW` names enabling tool. _[source-verified]_

## Consequence

Economic reconciliation must include the explicit pay tool; see LW-04.
