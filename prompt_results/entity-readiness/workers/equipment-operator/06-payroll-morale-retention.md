# Stage 6 — Payroll, morale and retention

**Verdict: Partially functional (source-verified).** The operator is paid from the validated hourly wage at 1.5× overtime, with payroll penalties, 6% workers-comp premium and claim handling, and morale/resignation are live. The wage band is enforced at the tool boundary but not in the state invariant (OPE-08). `updateWorkerDay` / `settleWorkerPay` accrue pay once per Night, and `pay_payroll` posts the ledger entry once.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `pay_payroll`, `set_workers_comp`, `pay_bonus`, `fire_worker`, `promote_worker` are single registry entries | Pass |
| **Reachable** | Payroll requires accrued `wagesPayableCents`; `pay_bonus` clamped; union-rep block may gate wage setting | Pass |
| **Executed** | Night settles each employed operator's day; `pay_payroll` validates → ledger → drawdown | Pass |
| **Effective** | Overtime multiplier, payroll penalty, comp premium and claims change cash/NAV; morale and resignation come from persisted state | Pass |
| **Observable** | `get_worker_performance` / observation expose wage, pay accrued, morale band, resignation risk, penalty and due day | Pass |
| **Durable** | `payAccruedCents`, `wagesPayableCents`, `payrollDueDay`/`payrollDueYearIndex` persist; second `pay_payroll` sees zero payable | Pass |

## Complete trace

- **Wage validation:** `hire_worker` validates against the operator's `machinery` band (1800–3200¢; line 504 `WAGE_OUT_OF_BAND`). `pay_bonus` clamps a raise to `ROLE_WAGE_BAND` (labour-management) and clamps morale; bonus cash is posted to the ledger, not minted. `set_worker_schedule` does not accept wage.
- **Daily accrual:** `updateWorkerDay` (`src/farmbench/engine/labor.ts`) pays `hours * hourlyWageCents`, with overtime hours at `overtimeMultiplier` (1.5). `createLaborSystem` calls it for each employed operator each day and `settleWorkerPay` adds the settled amount to `labour.wagesPayableCents`.
- **Settlement:** `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts`, order 49.9): validates `amountCents <= wagesPayableCents`, honours `unionRepLabourBlock`, computes `workersCompPremiumCents` (6% × covered share × amount, `WORKERS_COMP_PREMIUM_RATE = 0.06` in `labour-management.ts`), posts `labor` and `insurance` debits against cash via `postLedgerEntry`, draws down each worker's `payAccruedCents`, and clears the due/penalty once fully paid. A second call returns no-payable validation rather than double-posting.
- **Penalty:** `payrollPenaltyCents` (`labour-management.ts`) compounds at 2%/day `(1.02)^days - 1` over payable wages; `payrollOverdueDays` feeds `resignationRisk`.
- **Morale / retention:** `moraleBand` (`src/farmbench/engine/crew-morale.ts`) steps at 70/45/20 from engaged to quit-risk; `resignationRisk(fatigue, payLate) = min(1, fatigue/100 + (payLate ? 0.25 : 0))`; Night job satisfaction drifts morale, time-off adds +5, and an operator quits when `morale <= QUIT_MORALE_FLOOR` (15) with probability `max(0.05, resignationRisk(...))`, recorded as `WORKER_QUIT`.
- **Workers compensation:** `set_workers_comp` toggles coverage; Night claims use `workersCompClaimCents` and the farm cost is capped by `workersCompFarmCostCents` when covered (min $50, `5000`) and full otherwise; the comp cost is settled in Night.
- **Ledger/NAV:** `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) records wage/insurance lines once; `scoreFarmRun` consumes settled cash and includes wage liabilities in NAV.
- **Observation:** `get_worker_performance` returns `moraleBand`, `resignationRisk`, tier, task/coaching/warning/rework/incident counts and reliability score; worker observation includes wage, hours, shift, `resignationRisk`, `noShowProb`.

## Findings

- **OPE-08 (Low, source-verified):** `assertLabourWorkers` (`src/farmbench/engine/state/invariants-foundation.ts`) validates skill 0.3–2, shift (0,12], fatigue 0–100 and `hourlyWageCents` as a safe non-negative integer, but does not check the wage against the catalog band. If a future code path bypasses handler validation, an out-of-band wage would not fail the invariant. Fix: add a band check (or a `wageBand` lookup) to the worker invariant.
