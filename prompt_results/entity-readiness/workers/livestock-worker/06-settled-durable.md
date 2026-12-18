# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Settlement / durability claim | Current-source result | Evidence class |
|---|---|---|
| Wages accrue and settle once | `updateWorkerDay` accrues regular pay + overtime × 1.5 only when allowed (`labor.ts:177-199`); Night `settleWorkerPay` zeroes accrual, publishes `lastSettledPayCents` and adds to `labour.wagesPayableCents` (`labor-system.ts:959-967`, `labor.ts:399-441`); `pay_payroll` debits `labor`/credits `cash` once and draws down worker accrual so Night cannot bill twice (`labor-payroll.ts:113-219`) | source-verified |
| Livestock band paid once | Band resolved from `ROLE_WAGE_BAND.livestock → livestock` (1600–2800¢); caller override outside band rejected (`labor.ts:430-486`); the same band's `hourlyWageCents` is what `updateWorkerDay` and `planChore` pay from | source-verified |
| Night premium settles | `planChore` adds `nightPremiumCents = basePay × 0.25` for `night_check`/`lambing_watch` into `payAccruedCents` (`task-assignments.ts:1071-1075`, `labor.ts:1397`); settled by the same `settleWorkerPay` pass | source-verified |
| Payroll penalty / workers comp | `payrollPenaltyCents` compounds `(1+0.02)^overdueDays − 1` on the overdue bill (`labour-management.ts:570-575,770-781`); `payrollPenaltyNight` posts two distinct fines with a high-water clamp (`finance-night.md#Insurance and payroll`, `finance/payroll-night.ts`); `workersCompPremiumCents` is charged by `pay_payroll` to `insurance`/`cash` by covered share, and covered injury claims cost only the deductible (`labour-management.ts:786-814`, `labor-system.ts:849-860,1018-1031`) | source-verified |
| Morale / resignation live | `moraleBand` steps 70/45/20; `resignationRisk = fatigue/100 + 0.25 if pay late`; Night quit lottery at morale ≤ 15 uses the larger of 0.05 and `resignationRisk` (`crew-morale.ts:6-16`, `labor-system.ts:881-909`); late/no_show duty docks morale/reliability (`workforce.ts:763-830`) | source-verified |
| **LW-01 — Night duty rounds do not post care cost** | `runDutyRound` posts `CARE_TASK_SPECS[task].costCents` via `pay()` to `CARE_EXPENSE_ACCOUNTS[task]` (`workforce.ts:548-558`); `advanceStandingDuties` never calls `pay()` and never calls `creditCareReserves` (`workforce.ts:693-852`). A Night vaccinate/vet/foot_trim/deworm/shear/dispose round mints the care effect without the 1,500–15,000c expense and without the inventory reserve credit. This is an under-posting economic asymmetry between two live paths on the same duty. | source-verified |
| NAV includes wage liabilities | `outstandingObligationsCents` adds `state.labour.wagesPayableCents` alongside scheduled payables, accounts_payable, taxes, mortgages and lease rent (`scoring.ts:1554-1584`); wage cash outflow reduces `finance.cashCents` through the ledger | source-verified |
| Invariants survive tick/phase/year | `assertStateInvariants` runs at Night close and on snapshot reads (`simulation.md#Farm state and invariants`); `assertStandingDutiesState` bounds duty/completion collections and validates known specialties (`invariants-extra.ts:1744-1800`); `assertWithholdingReconciled` ties escrow to a failed review (`labor.ts:449-474`); `assertLedgerBalanced` guards every check (`finance.md#Ledger`); standing keys survive snapshot write/parse (`invariants-standing-reload.ts`) | source-verified |
| Absolute-day rollover | Duty stamps, night-exposure recovery, payroll deadlines and cert cooldown use `yearIndex*365 + day` ordinals (`workforce.ts:702-710,1060-1064`, `labor-system.ts:241-242`) | source-verified |

## Complete trace

`assign_task`/`manage_workforce run_round` → worker `payAccruedCents` → Night `createLaborSystem` (`dutyHoursForWorkerOnDay` + `updateWorkerDay` + `rollInjury`/illness/quit + `settleWorkerPay`) → `labour.wagesPayableCents` → `pay_payroll` → `postLedgerEntry(labor/cash, insurance/cash)` → `finance.cashCents` → `scoreFarmRun`/`outstandingObligationsCents` → NAV obligations bucket. Standing-duty completions and worker seams persist in `extendedSystems.standingDuties` / `workerSeams` and are checked by the hub at Night close and snapshot read. **The care-cost branch is missing on the Night path (LW-01).**

## Assessment

**Partial.** Wage, premium, penalty, comp, morale and NAV settlement are once-only and durable. LW-01 prevents the Night standing-duty loop from settling the care-task expense/inventory leg that the equivalent manual path settles.
