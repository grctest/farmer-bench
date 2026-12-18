# Stage 6 — Payroll, morale and retention

**Question:** Are wages posted once through `postLedgerEntry`, does pay reconcile with hours and duty assignments, do morale/reliability/retention respond to work/pay/incidents, is a morale or pay failure visible rather than a silent field, and do firing/rehiring keep a coherent identity?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Wages posted once | `labor.ts#settleWorkerPay` (399) → `wagesPayableCents`; `tools/registry/labor-payroll.ts#pay_payroll` posts `labor`/`cash` (+ insurance premium) once and clears accrual | source-verified |
| Pay reconciles with hours | `labor.ts#updateWorkerDay` (178) uses `paidHours ?? hoursWorked`, regular + overtime; **but** Night `dailyLaborCycle` premium is added then `updateWorkerDay` re-adds full overtime and raw fatigue | source-verified (MO-06) |
| Duty hours included in pay | `labor-system.ts:759–770` adds `dutyHours` to `hoursWorked` and `bookedHours` | source-verified (MO-05) |
| Morale / reliability / retention | `crew-morale.ts#moraleBand`, `#resignationRisk`; `labor-system.ts:791–803` morale target; `worker-performance.ts#advanceWorkerPerformanceNight`; `advanceStandingDuties` no-show lowers morale/reliability | source-verified |
| Pay failure visible | `payrollPenaltyCents` compounding late charge; `CRITICAL_TASK_REVIEW_FAILED` notice; `send_to_processing`/obligation payable wall; `get_upcoming_obligations` | source-verified |
| Firing keeps final paycheck / identity | `tools/registry/labor.ts#fire_worker` (1048) sets `employed:false`, preserves `payAccruedCents` into `wagesPayableCents`; `hireWorker` rejects duplicate ids | source-verified |
| Hire-market wage band | `labour-management.ts#ROLE_WAGE_BAND` maps `operator → machinery`; market candidates are role-agnostic (skill/reliability/wage only) | source-verified (MO-04) |

## Complete trace

- **Public tool/action + schema:** `hire_worker`, `fire_worker`, `pay_payroll`, `train_worker`, `coach_worker`, `manage_workforce`, `get_upcoming_obligations`, `get_worker_performance`.
- **Registration / availability:** payroll group at 49.9; `assign_task` after first hire; `fire_worker` M/A/E.
- **Handler:** `settleWorkerPay`, `pay_payroll.invoke`, `hireWorker`, `fire_worker.invoke`.
- **Engine mutation:** `wagesPayableCents`, `worker.payAccruedCents/fatigue/morale/injury`, `ledger.journal`, `finance.cashCents`.
- **Scheduler/Night caller:** `createLaborSystem` Night block (accrue, injury roll, resignation, settle); `createFinanceSystem` payroll pass.
- **Persisted state/invariants:** `assertLedgerBalanced`, `assertWorkerSeamsState`, payroll deadline high-water marks.
- **Observation/alert:** `readiness.crew[].morale/performance/noShowProb`, `get_upcoming_obligations`, notices for withheld pay, injury, illness, no-show/late duty.
- **Ledger/NAV:** wages are a liability then a cash debit; over-accrued wages (MO-06) overstate the bill and reduce NAV excessively when paid.
- **Exact source symbols:** `settleWorkerPay`, `pay_payroll`, `updateWorkerDay`, `dailyLaborCycle`, `moraleBand`, `resignationRisk`, `fire_worker`, `hireWorker`, `ROLE_WAGE_BAND`.

## Assessment

**Partial.** Settlement is once-keyed, retention/morale consequences are visible, and firing/rehiring is coherent. Pay and fatigue are currently double-applied on Night worked days (MO-06), duty hours can exceed the 1.5× band (MO-05), and the hire market is role-agnostic (MO-04).
