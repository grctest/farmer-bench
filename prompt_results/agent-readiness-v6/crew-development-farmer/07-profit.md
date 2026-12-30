# 07 — Profit

**Verdict: Not verifiable economically (source-verified wiring only; no 365-day run).**

Technical support for the cost/benefit chain is traced below. Economic viability for this persona is **not** established: no fixed-seed season was executed, and neither seed 1 nor the generic reference year may be used as evidence here.

## Cost and benefit chain (all source-verified)

| Flow | Amount / rule | Symbol | Ledger / settlement |
|---|---|---|---|
| Hire | `max(5,000, 5,000×surge×reliabilityUpcharge)`; surge 1.25 calving / 1.35 planting / 1.40 harvest | `hiringCostCents`, `HIRE_SURGE_MULTIPLIERS` | debit `labor` / credit `cash` in `hire_worker` |
| Wage | band-clamped `hourlyWageCents`, `shiftHours` ≤ 12, 1.5× OT | `hire_worker`, `ROLE_WAGE_BAND` | `updateWorkerDay` accrues `payAccruedCents`; Night `settleWorkerPay` adds to `wagesPayableCents` |
| Payroll | `pay_payroll` (exact) → debit `labor` + comp premium to `insurance` / credit `cash`; late penalty compounds 2%/day after 7 days | `labor-payroll.ts`, `payrollPenaltyCents` | paid once; second call cannot move cash |
| Workers' comp | covered: `min(5,000, claim)`; uncovered: `medical + 2/3 × dailyWage × daysLost` (15,000 minor / 60,000 major) | `workersCompClaimCents`, `workersCompFarmCostCents` | Night `insurance` / `cash` posting, once per claim |
| Training | 12,500c per session, +0.1 skill | `TRAINING_COST_CENTS`, `trainWorker` | `professional_fees` / `cash` |
| Certification exam | 6,000c per attempt; failure keeps the fee, 7-day cooldown, 12-attempt cap | `attemptCertification` | `professional_fees` / `cash` |
| Review withholding | task-hours × `hourlyWageCents` escrowed on failed critical work | `failedTaskWithholdingCents`, `settleWorkerPay` | moved to `withheldPayCents`; released to `wagesPayableCents` on `ok` review |
| Duty cost | `CARE_TASK_SPECS[task].costCents` per completed care duty | `workforce.ts#runDutyRound`, `advanceStandingDuties` | debit care expense / credit `cash` |
| Attendance penalty | no-show docks a full day's pay, late half | `advanceStandingDuties` | reduces `payAccruedCents` (so lowers the payroll bill) |
| Output quality | `workerSkillFactor` (0.9 + 0.1·performance + skill≤0.1 bonus) × (1 − fatigue debit ≤0.2) multiplies harvest lot value | `workforce.ts#workerSkillFactor` ← `crop-completion-harvest.ts` | settled at harvest into inventory value |
| Output quantity / capacity | crew = `1 + employed` hands; onboarding ramp (14 days + 2 in peak) reduces effective crew-hours; chore and duty hours reserved | `capacityResourcesForState`, `onboardingRampFactor` | scheduler dispatch |
| Terminal NAV | `wagesPayableCents` + `withheldPayCents` are counted as payables, not double-counted with `accounts_payable` | `scoring.ts#computeNav` | scoring basis |

## Trace

- **Exposed / Reachable.** Every money-moving path is a registered tool (`hire_worker`, `pay_payroll`, `train_worker`, `manage_workforce`, `assign_task`, `set_worker_schedule`, `fire_worker`) with a phase gate and integer-cent arguments. `hire_worker` is additionally gated by `externalLaborAllowed`; `assign_task` and `delegate_work_order` require an employed hand.
- **Executed → settled.** Each debit is a balanced `postLedgerEntry` pair and updates `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`; Night settlement posts only what was not already posted (same-day payroll draws down `payAccruedCents`, and the Night pass cannot re-bill it).
- **Effective.** The economic levers a crew developer would pull (skill, specialty, certification, roster, spend cap, review discipline) change: harvest lot value (`workerSkillFactor`), which operations a hand can bind (`operatorQualifiedForOperation`), chore quality (`gradeTaskWork`), no-show probability (`noShowProbFor`), and whether a critical ticket pays (`settleWorkerPay`).
- **Observable.** `get_upcoming_obligations` and `Observation.cashFlow` include `wagesPayableCents`; `get_worker_performance` reports the withheld escrow; `get_action_capacity` reports reserved duty/chore hours.
- **Repeatable.** Year boundary: `attemptCertification` cooldown, `lastDoneYearIndex/Day`, `hiredYearIndex`, and `payrollDueYearIndex` all use year-stamped or absolute-day arithmetic. A second assignment→review→payroll cycle reuses the same keys; `lastScoredTaskId` and `lastScoredHaulId` prevent re-scoring across years; `retireSettledTaskAssignments` bounds ticket history.
- **Durability.** All seams are hashed state (`workerSeams`, `extendedSystems.standingDuties`, `taskAssignments`, `labour.wagesPayableCents`); invariants bound scores and counters; `assertWithholdingReconciled` keeps the escrow consistent after a release.

## Economic arithmetic (source-derived; **not** a settlement or profitability claim)

Using the published constants only:

- Two `machine_operator` hands at the opening (skill 0.6, 8 h, wage band floor → typical `hourlyWageCents` 1,860 from `1500 + 0.6×600` at the market floor) cost roughly `0.6 × 8 × 1,860 ≈ 8,900c/day` per hand plus 6% comp; two specialists ≈ 18,900c/day before OT.
- Reaching `machine_operator` from the opening `skill 0.3–0.5` market candidate (off-peak 0.5–1.7 range) needs at least 0–3 training sessions (0–37,500c) and possibly a 6,000c `equipment_training` exam (0.7 pass at floor skill ⇒ ~1.4 attempts ≈ 8,600c expected).
- 40 ac `F-001` at the opening soil and typical corn price: the incremental yield gain from `workerSkillFactor` is at most ~+10% (performance 1.0 vs 0.85 ⇒ 0.9 + 0.1 = 1.0 vs 0.985; skill +0.1 bonus) and a fatigue of 50 costs 0.0, fatigue 90 costs 0.2 ⇒ up to ~20% lot-value swing. That is the only source-verified lever by which crew quality changes output; whether it clears two wages plus cert fees on a given seed is a run-time question.
- **Not verifiable**: profitability for `--seed 1`, for this persona, or in this ruleset can only be established by an executed 365-day run (not authorized here).

## Evidence matrix

| Claim | Result | Evidence class |
|---|---|---|
| Every crew cost posts once through the ledger | ✅ | source-verified |
| Wages and withheld pay included in NAV once | ✅ | source-verified |
| Review discipline affects pay (withholding/release) | ✅ | source-verified |
| Worker quality changes harvest value | ✅ | source-verified |
| Year boundary arithmetic | ✅ | source-verified |
| 365-day profitability for seed 1 / persona | ❌ not run | not verifiable |

## Findings

The incomplete pieces that matter for this stage are CW-05 (spend-authority proxy could let an over-cap job through and break a margin guard) and CW-06 (manual `run_round` can inflate duty hours → extra wage accrual). See [findings-and-fixes.md](findings-and-fixes.md).

