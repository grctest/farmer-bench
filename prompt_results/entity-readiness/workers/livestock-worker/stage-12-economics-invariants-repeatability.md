# Stage 12 — Economics, profit, invariants and repeatability

Prompt section 3.12: reconcile a fixed-seed 365-day season through livestock wages at the
livestock band, night premiums, payroll penalties and workers comp against the herd-health
and welfare actually achieved; repeat a second season; prove standing duties, bedding age,
specialties and performance persist; and prove guard paths fail safely. Report technical
support and economic viability separately — do not infer livestock-worker profitability from
the scripted reference or one seed.

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Wages | Night pass books order hours + duty hours, `dailyLaborCycle` adds overtime premium, `updateWorkerDay` adds straight pay at `hourlyWageCents` (band-restricted at hire) | `labor-system.ts`, `labor.ts#updateWorkerDay`, `#dailyLaborCycle` | source-verified |
| Night premium | `TASK_KIND_SPECS` `nightPremiumMultiplier` 1.25 for night_check/lambing_watch, applied by `planChore` | `task-assignments.ts#TASK_KIND_SPECS` | source-verified |
| Payroll penalties | `payrollPenaltyCents` compounds on the overdue bill; `PAYROLL_DEADLINE_DAYS` and `payrollOverdueDays` persist on `LabourState` | `labour-management.ts#payrollPenaltyCents`, `labor-system.ts` | source-verified |
| Workers comp | premium quoted on the pay run; claims posted to `insurance`/`cash` at Night for injuries, covered share from `workersCompCovered` | `labor-management.ts#workersCompPremiumCents`, `labor-system.ts` | source-verified |
| Ledger once | `pay_payroll` posts once per bill and decrements `wagesPayableCents`; `postLedgerEntry` each call; no cash double-post on retry (second call rejects `VALIDATION_ERROR`) | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | source-verified |
| Wage-*bonus* / free medicine exploit | Night standing duty applies `recordCareTask` (health + reserve credit) but never charges `CARE_TASK_SPECS[task].costCents` (vaccinate 5,000, vet 15,000, foot_trim 3,000, deworm 1,500, dispose 2,500, shear 2,000) | `workforce.ts#advanceStandingDuties`, `care.ts#CARE_TASK_SPECS` | source-verified (LW-01) |
| Conservation | every payment in the livestock-worker path is a balanced debit/credit pair; `runDutyRound` pays cost only when cash covers it | `workforce.ts#pay`, `ledger.ts#postLedgerEntry` | source-verified |
| Persistence / invariants | `assertStandingDutiesState` validates the roster seam; `WorkerState`, `standingDuties`, `bedding` stamps, `specialty`, `performanceScore` are all persisted fields on the state | `state/invariants-extra.ts#assertStandingDutiesState`, `state/types.ts` | source-verified |
| Year boundary | day indices use `yearIndex * 365 + day` (absolute-day ordinals) for duty overdue, care ages, attempt cooldowns | `workforce.ts#advanceStandingDuties`, `care.ts#careStatus` | source-verified |
| Repeatability / 365-day | no fixed-seed dispatcher probe was run; source arithmetic shows a daily roster of 11 duties × average hours fits inside a hired hand's 1.5× shift band with room, but a second-season assertion is not made | — | **not verified** |

## Economic reading (source arithmetic only)

- The livestock band caps the wage at 2,800¢/hr and floors it at 1,600¢/hr; the hire handler
  rejects anything outside the band, so an agent cannot over/under-pay via the tool.
- Because `advanceStandingDuties` skips the per-task supply/medicine cost (LW-01), a roster
  with daily `vaccinate` (5,000c) and weekly `vet` (15,000c) is *artificially* cheaper than the
  manual `husbandry_task` path. Any season-level profitability computation that uses rostered
  health duties is therefore biased upward until LW-01 is fixed.
- No claim is made about a specific season's profitability. The technical support result is
  separate: the loop is wired and computes real wages/comp; the economics are source-consistent
  except for the measured LW-01 omission.

## Stage verdict

**Not verifiable** for repeatability and economic outcome (no runtime probe, no second-season
run). Source-verified defects: LW-01 (free night health duties) and LW-03 (repeat `run_round`
burns cash). Everything else that this stage checks is wired.
