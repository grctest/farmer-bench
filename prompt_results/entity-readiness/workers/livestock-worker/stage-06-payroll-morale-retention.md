# Stage 6 - Payroll, morale and retention

Stage verdict: **Partially functional**.

Wages accrue per band on the worker, settle once at Night into `wagesPayableCents`, and
`pay_payroll` is the single cash settlement with a workers-comp premium. Morale and resignation are
live. Duty no-shows dock pay, but a hand on approved time off is skipped by that Night's wage
settlement.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Accrual | [[src/farmbench/engine/labor.ts#updateWorkerDay]] pays `regularHours*wage + overtimeHours*wage*multiplier` (158-190). |
| Settlement | [[src/farmbench/engine/labor.ts#settleWorkerPay]] (334-404): zeroes `payAccruedCents`, withholds failed-critical pay, stamps `lastSettledPayCents`; labor-system.ts:846-870 adds the amount to `wagesPayableCents` once per Night. |
| Payroll | `pay_payroll` (labor-payroll.ts:19-227) posts `labor` debit / `cash` credit, plus a 6% comp premium (`WORKERS_COMP_PREMIUM_RATE`, labour-management.ts:584) on the covered share. |
| Penalty | `PAYROLL_DEADLINE_DAYS = 7`, compounding `payrollPenaltyCents` quoted at Night (labour-management.ts:576-578, 776-789) and assessed in `finance/payroll-night.ts`. |
| Morale | `jobSatisfaction` (labour-management.ts:49-75) -> EWMA 0.2 toward target (labor-system.ts:806-822); quit lottery at morale <= 15 with `max(0.05, resignationRisk(...))` (labor-system.ts:900-925). |
| Comp claim | Night injury prices `workersCompClaimCents` and posts deductible/full schedule (labor-system.ts:948-1006). |

## Findings

- **LW-08 (Low)** - duty `late`/`no_show` moves reliabilityScore and morale (workforce.ts:732-800)
  but never the rolling `performanceScore`; [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] only folds lifecycle tickets (270-330).
- **LW-11 (Low)** - the approved-time-off branch (labor-system.ts:745-772) returns before
  `settleWorkerPay`, so a resting hand's earned pay is not added to the payable bill that Night and
  the payroll deadline does not age on it. Pay is retained on the worker and settled after the
  time off ends.
