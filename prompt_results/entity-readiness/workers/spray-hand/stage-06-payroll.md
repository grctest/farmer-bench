# Stage 6 — Payroll, morale and retention

## Scope

Wages post once through `postLedgerEntry`; pay reconciles with hours/duty assignments; morale, reliability and retention respond to fair pay and incidents; a pay/morale failure has a visible consequence; rehiring yields a coherent identity.

## Stage verdict

**Functional** (source-verified) — with the caveat that a `spray_duty` completion contributes no hours to pay (part of SPRAY-04).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool / schema | `pay_payroll` (`domain: labor`, `phase: M/A/E`, action `pay`), amount optional; `hire_worker`; `manage_workforce`. | `tools/registry/labor-payroll.ts#laborPayrollToolEntries`; `tools/registry/labor.ts` | source-verified |
| Accrual | `createLaborSystem` accrues hours (order ticks × 2h + chore/duty hours), `updateWorkerDay` adds `payAccruedCents` with overtime multiplier when allowed; Night turns accrual into `wagesPayableCents`. | `engine/labor.ts#updateWorkerDay`; `engine/labor-system.ts#createLaborSystem`; `engine/labor.ts#settleWorkerPay` | source-verified |
| Ledger | `pay_payroll` posts one `labor` debit / `cash` credit for the chosen amount plus a `insurance` debit for the workers-comp premium; draws down `payAccruedCents` and `wagesPayableCents` so the Night pass cannot re-pay the same wages. | `tools/registry/labor-payroll.ts` (postLedgerEntry); `engine/ledger.ts#postLedgerEntry` | source-verified |
| Deadline / penalty | `PAYROLL_DEADLINE_DAYS = 7`, `payrollPenaltyCents`; overdue bill adds a Night finance penalty. | `engine/labour-management.ts#payrollPenaltyCents`; `engine/finance-system.ts` | source-verified |
| Morale | Night morale moves toward `jobSatisfaction` (wage floor, housing, fatigue, stress, overdue pay); `resignationRisk` + `QUIT_MORALE_FLOOR` can end employment with a `WORKER_QUIT` notice; `get_worker_performance` reports morale band and resignation risk. | `engine/labor-system.ts#dailyLaborCycle`; `engine/crew-morale.ts#resignationRisk`, `moraleBand`; `engine/worker-performance.ts#workerPerformanceReport` | source-verified |
| Reliability | No-show/late docks `reliabilityScore` and morale and reduces that day's pay. | `engine/workforce.ts#advanceStandingDuties`, `advanceSprayStandingDuties` | source-verified |
| Rehire coherence | `fire_worker` sets `employed=false`; `hire_worker` generates a fresh `workerId`; existing worker seam for a fired id is not re-used. `hireMarketCandidate` draws skill/reliability deterministically. | `tools/registry/labor.ts#fire_worker`; `engine/labour-management.ts#hireMarketCandidate` | source-verified |
| Settlement / NAV | `scoreFarmRun` includes unpaid `labour.wagesPayableCents` and `payAccruedCents` as liabilities. | `engine/scoring.ts` lines 1668–1703 | source-verified |

## Trace summary

Wages accrue on real hours, settle to `wagesPayableCents` nightly, and are paid exactly once by `pay_payroll`. Morale is driven by a real satisfaction target and drives resignation. The only economic hole is that a `spray_duty` itself accrues no hours/pay (SPRAY-04).

## Findings referenced

- SPRAY-04 (spray duty hours/pay absent).
