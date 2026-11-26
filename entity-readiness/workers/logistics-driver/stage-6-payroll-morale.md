# Stage 6 — Payroll, morale and retention

This stage checks that the logistics-band wage settles once with overtime, that payroll penalties and workers-comp apply, that morale/resignation are live, that no-show/quit on a haul day leaves the load recoverable, that per-diem is genuinely absent, and that wages post once to the ledger.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Wage settled once with overtime | source-verified | `engine/labor.ts:81-102,120-167`; `engine/labor-system.ts:861-885` | Pass |
| Overtime multiplier | source-verified | `engine/labor.ts:86-92`; `engine/task-assignments.ts:799-803` | Pass |
| `payrollPenaltyCents` / `workersCompPremiumCents` live | source-verified | `engine/finance/payroll-night.ts:97-158`; `engine/labor-system.ts:1006-1033` | Pass |
| `moraleBand` / `resignationRisk` live | source-verified | `engine/crew-morale.ts:5-19`; `engine/labor-system.ts:817-845`; `engine/worker-performance.ts:296-330` | Pass |
| No-show/quit on haul day leaves load recoverable | source-verified | `engine/task-assignments.ts:393-401,478-516`; `engine/scheduler/index.ts:1166-1177` | **Partial — LOG-007** |
| Per-diem absent | source-verified | no `perDiem`/`per_diem` symbol in `src/` (grep) | Pass |
| `postLedgerEntry` posts wages once | source-verified | `tools/registry/labor-payroll.ts:24-169` | Pass |
| Unpaid wages counted as NAV liability | source-verified | `engine/scoring.ts:1014-1029` | **Fail — LOG-005** |

## Full trace

**Public tool/action + exact schema.** `pay_payroll` (`tools/registry/labor-payroll.ts:14-172`, `amountCents`/`amount_cents`, phase `M/A/E`), `set_workers_comp`, `assign_task`, `get_worker_performance`, `rest_until_fit`. Generated schemas cover the handler keys (source-verified).

**Registration / availability.** `laborPayrollToolEntries` spread once (`tools/registry.ts:171`); `pay_payroll` requires `state.labour !== undefined && wagesPayable > 0`.

**Handler.** `pay_payroll` validates `0 < amountCents <= wagesPayable` (34-49), computes `coveredShare` from `lastSettledPayCents ?? payAccruedCents` of employed hands (50-80), checks cash, posts wages `labor`/`cash` and the comp premium `insurance`/`cash` (89-124), reduces `wagesPayableCents` (125-150). `set_workers_comp` rejects `CONTRACTOR` (186-195).

**Engine mutation.** `updateWorkerDay` (`engine/labor.ts:81-102`) accrues `regularHours*wage + overtimeHours*wage*multiplier` and fatigue; `settleWorkerPay` (120-167) moves accrued pay to `wagesPayableCents` with review withholding and a `CRITICAL_TASK_REVIEW_FAILED` notice. The night labor pass performs injury/quit rolls (777-846), computes morale toward `jobSatisfaction` (741-761), calls `settleWorkerPay` (861-885), posts comp claims to `insurance/cash` (920-967), ages the payroll deadline (968-989), quotes (never posts) the late penalty (1006-1033), and persists `labour` (1036-1050). `payrollPenaltyNight` (`engine/finance/payroll-night.ts:97-158`) posts incremental late fines to `fines/cash`.

**Scheduler / Night caller.** `createLaborSystem` (`engine/labor-system.ts:623-1095`) is wired into `createStandardSystems` (`engine/systems.ts:157-195`) and `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26`). `noShowProbFor` is consumed by `planChore` (`engine/task-assignments.ts:760-767`) and `advanceStandingDuties` (`engine/workforce.ts:321-328`), **not** by work-order dispatch.

**Persisted state + invariants.** `labour.wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays`, `payrollPenaltyAssessedCents` (`engine/labor.ts:58-72`), `WorkerState.morale`, `injury`, `resignedDay`, `lastSettledPayCents`, `withheldPayCents` (`engine/labor.ts:19-56`); validated by `assertStateInvariants` and ledger invariant (`ledger cash === finance.cashCents`).

**Observation / alert.** `PAYROLL_NOW`, `PAYROLL_LATE_PENALTY`, `WORKER_INJURY`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED` notices; `Observation.cashFlow` payable wall (`engine/finance/obligations-night.ts:77-103`); `workerPerformanceReport` morale band/resignation risk.

**Ledger / NAV settlement.** Wages and premium post once via `pay_payroll`; comp claims post at Night. **But** `outstandingObligationsCents` (`engine/scoring.ts:1015-1029`) omits `state.labour.wagesPayableCents`, so an unpaid bill never reduces NAV (LOG-005).

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Partial · Observable Pass · Settled **Fail (LOG-005)** · Repeatable Not re-probed.

**Stage verdict: Partially functional.** Payroll, overtime, comp, morale and injury/quit are live and persist; no-show does not touch haul work orders and unpaid wages are outside NAV liabilities. Per-diem is correctly not simulated.
