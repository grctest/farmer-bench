# Gate 06 — Settled and durable

Pass criteria: cash, receivables, inventory and NAV post once; invariants and snapshots
survive the next tick, phase and year boundary; scoring includes the relevant assets and
liabilities.

| Settlement | Where | Evidence |
|---|---|---|
| wages accrued at Night via `settleWorkerPay`, posted to `wagesPayableCents` | `createLaborSystem` | source-verified |
| `pay_payroll` single debit (labor + comp premium separately) | `labor-payroll.ts`; same-day drawdown of `payAccruedCents` | source-verified |
| late payroll penalty | `payrollPenaltyCents`, `payrollPenaltyNight` | source-verified |
| workers-comp premium / claim | `workersCompPremiumCents`, `workersCompClaimCents`, Night claim posting | source-verified |
| failed-critical pay escrow | `settleWorkerPay` + `verifyTask` release share one authority (`withheldPayCents`) | source-verified |
| soil test fee posts once (professional_fees / cash) | `soil_test` handler | source-verified |
| soil test nitrate credit settles once | `nitrateCreditSettlement` stamp | source-verified |
| worker state across tick/year | persisted `labour.workers`; `hiredDay/hiredYearIndex`; `elapsedHireDays` handles year wrap | source-verified |
| invariants | `assertStateInvariants` → uniqueness sweep includes `labour workers` ids; `assertWithholdingReconciled`; `assertDelegationState` bounds `wastedHours`/`progressHours` | source-verified |
| scoring / NAV | `scoreFarmRun` via terminal NAV; wages are expenses, not assets | source-verified |

Verdict: **pass** (source-verified).
