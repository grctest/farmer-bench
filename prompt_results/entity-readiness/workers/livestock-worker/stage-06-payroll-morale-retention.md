# Stage 06 — Payroll, morale and retention

Prompt section 3.6: does `settleWorkerPay` pay the livestock band once (with any night
premium), do `payrollPenaltyCents` and `workersCompPremiumCents` apply, are
`moraleBand`/`resignationRisk` live, and does a no-show/shortfall have an economic and
welfare consequence with `postLedgerEntry` posting wages once?

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Pay settlement | Night pass builds each worker's booked hours (`orderHours` + duty hours), runs `dailyLaborCycle` (overtime premium) then `updateWorkerDay` (straight pay), then `settleWorkerPay` moves `payAccruedCents` into `wagesPayableCents` and leaves `lastSettledPayCents` | `labor-system.ts` (~760–1010), `labor.ts#settleWorkerPay` | source-verified |
| Single cash settlement | `pay_payroll` posts `labor` debit / `cash` credit and an `insurance`/`cash` workers-comp premium line; reduces `wagesPayableCents` so a second call refuses with `VALIDATION_ERROR` (no once-key needed) | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | source-verified |
| Night premium | night tasks carry `nightPremiumMultiplier: 1.25` in `TASK_KIND_SPECS`; planChore applies it to the chore pay | `task-assignments.ts#TASK_KIND_SPECS` | source-verified |
| Payroll penalty | `payrollPenaltyCents(overdueCents, overdueDays)` compounds `(1 + rate)^days - 1`; quoted at Night into `labourManagement.payrollPenaltyCents` and `payrollOverdueDays` ages after `PAYROLL_DEADLINE_DAYS` | `labour-management.ts#payrollPenaltyCents`, `labor-system.ts` (~1100–1150) | source-verified |
| Comp premium | `workersCompPremiumCents(payrollCents)` quotes the premium; the Night injury hook prices `workersCompClaimCents` and posts an `insurance`/`cash` debit | `labour-management.ts#workersCompPremiumCents`, `#workersCompClaimCents`, `labor-system.ts` (~1035–1075) | source-verified |
| Morale | `moraleBand` (engaged ≥70, steady ≥45, strained ≥20, quit-risk <20); morale drifts 20%/night toward `jobSatisfaction` (fatigue, stress, overdue pay) with wage-pressure penalties; duty `late`/`no_show` dock it | `crew-morale.ts#moraleBand`, `labor-system.ts` (~830–860), `workforce.ts#advanceStandingDuties` | source-verified |
| Resignation | `resignationRisk(fatigue, payLate)` = fatigue/100 (+0.25 when overdue); Night quit roll requires morale ≤ 15, **not** direct use of `resignationRisk` except as a floor | `crew-morale.ts#resignationRisk`, `labor-system.ts` (~930–955) | source-verified |
| No-show consequence | `no_show` forgoes the payroll for that day's duty hours, docks morale and reliability, and leaves the care ledger unstamped so the forced-offence penalty (`careStatus.healthPenaltyPerDay`) accrues | `workforce.ts#advanceStandingDuties`, `care.ts#careStatus` | source-verified |

## Notes

- Duty completion hours are derived at Night from the persisted completion ledger and booked
  once (`dutyHoursForWorkerOnDay`). An assignment `no_show` (both in `assign_task` and in
  `advanceStandingDuties`) accumulates neither hours nor pay, so the no-show has a real
  economic effect.
- The `payrollPenaltyCents` figure is quoted only; the late-pay finance posting is owned by
  the finance system (per the source comment "Notice-only payroll wall"). This is consistent
  with the documented two-authority split.
- `resignationRisk` is exported and used as a floor on the quit probability; the quit itself
  still requires a `morale ≤ 15` gate.

## Stage verdict

**Functional** (source-verified). Payroll settles once, comp and penalties are live, and
morale/resignation are wired. Runtime ordering not re-probed.
