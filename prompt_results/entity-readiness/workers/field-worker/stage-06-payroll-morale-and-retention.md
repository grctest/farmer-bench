# Stage 6 — Payroll, morale and retention

**Stage verdict: Partially functional.** Wages accrue from field band rates and settle once into `wagesPayableCents` at Night, but cash only falls when the `pay_payroll` tool is called; penalty and comp premium are quoted/stored, not posted by the night pass.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `pay_payroll`, `set_workers_comp`, `coach_worker` exposed once (source-verified) |
| Reachable | PASS | Unpaid wage bill required (source-verified) |
| Executed | PASS | `settleWorkerPay` posts once into payable (source-verified) |
| Effective | PARTIAL | Penalty/premium quoted; finance posts penalty (source-verified) |
| Observable | PASS | `PAYROLL_NOW` notice names `pay_payroll` (source-verified) |
| Settled | PARTIAL | Cash falls only on `pay_payroll` (source-verified) |
| Repeatable | PASS | Overdue days persist and reset (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `settleWorkerPay` withholds on failed review, zeroes accrual | `src/farmbench/engine/labor.ts:169-211` | source-verified |
| Night settles to `wagesPayableCents` | `src/farmbench/engine/labor-system.ts:1052-1056` | source-verified |
| `payrollPenaltyCents` / `workersCompPremiumCents` quoted into labourManagement | `src/farmbench/engine/labor-system.ts:1193-1221` | source-verified |
| `moraleBand` / `resignationRisk` live | `src/farmbench/engine/crew-morale.ts:6,13` | source-verified |
| `PAYROLL_NOW` notice enablingTool `pay_payroll` | `src/farmbench/engine/labor-system.ts:1180-1191` | source-verified |

## Full trace

- **Public tool + schema.** `pay_payroll` (`labor-payroll.ts:19`), `set_workers_comp`, `coach_worker`, `warn_worker`. _[source-verified]_
- **Handler.** Night maps workers through `settleWorkerPay`; `pay_payroll` settles bill into cash/ledger. _[source-verified]_
- **Engine mutation.** `wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays`, `withheldPayCents`. _[source-verified]_
- **Scheduler / Night.** `advanceDelegationNight` closes failed tasks before payroll settles. _[source-verified]_
- **Observation.** `crewHint`/readiness expose morale band and unpaid bill notice. _[source-verified]_
- **Ledger / NAV.** Comp claims post insurance/cash at Night; wages post at `pay_payroll`. _[source-verified]_
- **Exact symbols.** `settleWorkerPay`, `payrollPenaltyCents`, `workersCompPremiumCents`, `moraleBand`, `resignationRisk`, `pay_payroll`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Payroll is settled once but deferred to an explicit tool; economic reconciliation must include that tool call. See FW-05.
