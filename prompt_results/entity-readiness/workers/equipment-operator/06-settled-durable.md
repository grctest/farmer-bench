# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| Double-entry ledger, no mint | `postLedgerEntry` rejects unbalanced postings, appends monotonic `POST-` sequence — `src/farmbench/engine/ledger.ts:150,223-250`; `assertLedgerBalanced` — `ledger.ts:438` | source-verified |
| Overtime pays 1.5× and caps at shift×1.5 | `OWNER_OPERATOR_BANDS.overtimeMultiplier = 1.5` from `labour.json:25`; `dailyLaborCycle` caps booked hours and ignores excess — `labor-system.ts:164-196`; `updateWorkerDay` regular + overtime — `labor.ts:177-199` | source-verified + committed-artifact |
| Accrual settles once to payable | Night `settleWorkerPay` zeroes `payAccruedCents`, adds `amountCents` to `wagesPayableCents` — `labor-system.ts:959-967`, `labor.ts:399-441` | source-verified |
| `pay_payroll` single cash debit | amount ≤ `wagesPayable`, credits cash, reduces payable and clears matching accrual; second call with no payable returns `VALIDATION_ERROR` — `labor-payroll.ts:25-221` | source-verified |
| Payroll penalty + comp premium | `payrollPenaltyCents` compounds `(1+0.02)^days - 1` — `labour-management.ts:770-783`; `workersCompPremiumCents` 6% — `labour-management.ts:785-791`; both quoted at Night, penalty posted by finance — `labor-system.ts:1102-1128` | source-verified |
| Workers-comp claim posts once | Night posts `insurance`/`cash` claim pair with `NOTICE-COMP-*` — `labor-system.ts:1017-1063`; covered claim costs only deductible — `labour-management.ts:825-834` | source-verified |
| Failed-review withholding escrowed, not lost | `withheldPayCents` accumulates; released only through `verifyTask` — `labor.ts:399-441`, `delegation.ts:448` | source-verified |
| Daily seam cleared at night | `resetOperatorDailyHoursNight` on every Night pass (hired and owner-only paths) — `labor-system.ts:638-643,1176-1181` | source-verified |
| NAV includes unpaid wages | `computeNav` payable wall includes `labour.wagesPayableCents` — `scoring.ts:1551,1583` | source-verified |
| Invariants at tick and snapshot | `assertStateInvariants` in `runTick`, night close and snapshot reads; worker/bound-operator uniqueness — `state/invariants.ts:1435-1443`; `assertLedgerBalanced` in every state check | source-verified |
| Year boundary | clock rolls day 365 into next `yearIndex` (`advancePhase`), absolute-day seam keys use `yearIndex*365 + day` — `core/calendar.ts` | source-verified (docs + code) |

## Complete trace

- **Public tool/action + schema:** `pay_payroll` (domain `labor`, order 49.9), `set_workers_comp`, `verify_task`.
- **Registration / availability:** `laborPayrollToolEntries` assembled once (`registry.ts:191`).
- **Handler:** `pay_payroll.invoke` posts wages + premium, reduces payable/accrual, recomputes cash from `accountBalanceCents`.
- **Engine mutation:** Night `createLaborSystem` accrues/truncates pay, posts comp claims, quotes penalty, advances payroll deadline stamps; `advanceWorkerPerformanceNight` folds reviewed work.
- **Scheduler / Night caller:** `createFinanceSystem` posts the late fee; `runNightDomainPasses` (private) runs all domain passes on both hired-crew and owner-only farms.
- **Persisted state / invariants:** `labour.wagesPayableCents`/due/overdue/assessed penalty, `worker.withheldPayCents`, `workerSeams`; invariant hub.
- **Observation / alert:** `PAYROLL_NOW` notice names `pay_payroll`; `get_upcoming_obligations` surfaces wages payable; `CRITICAL_TASK_REVIEW_FAILED` notice names `verify_task`.
- **Ledger / NAV settlement:** as matrix; no money-mint path found in hire/payroll/exam/training/injury flows.
- **Exact source symbols:** `postLedgerEntry`, `accountBalanceCents`, `settleWorkerPay`, `dailyLaborCycle`, `payrollPenaltyCents`, `workersCompPremiumCents`, `pay_payroll`, `computeNav`, `assertStateInvariants`, `resetOperatorDailyHoursNight`.
- **Evidence class:** source-verified; arithmetic from published constants; no multi-tick runtime replay.

## Assessment

**Pass.** Wages, overtime, penalties and comp claims post from persisted state through one balanced ledger, once per bill/claim; the daily-hours seam clears nightly; unpaid wages are a scored liability; invariants guard worker ids, bindings and ledger parity across ticks and snapshots. Durability across a full 365-day run was not runtime-verified (stage 7).
