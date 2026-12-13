# Findings and fixes - livestock worker

All findings are **source-verified** against the current checkout (seed 42, current ruleset,
canonical opening, 365-day horizon; no runtime probe). Severities: Critical / High / Medium / Low.

Summary: **0 Critical · 1 High · 3 Medium · 8 Low**.

---

## LW-01 (High) - Night standing-duty rounds bypass care-task cost and domain settlement

- Evidence: [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] records a care task at line
  730 without posting `CARE_TASK_SPECS[duty.task].costCents`; [[src/farmbench/engine/workforce.ts#runDutyRound]] (manual) posts the same cost at 517-529. `recordCareTask` applies
  `spec.healthDelta` but never touches cash ([[src/farmbench/engine/care.ts#recordCareTask]] 582-592). The husbandry tool additionally runs cold-chain vaccination, diagnostics,
  wool clip and disposal settlement ([[src/farmbench/tools/registry/animal-care.ts]] 588-760).
- Impact: a daily `vet` duty avoids the 15,000 c fee and still grants +5 health; `vaccinate`
  skips the 5,000 c fee, the cold-chain roll and immunity. Wages for the hours are still charged,
  so the chore is cheaper than the advertised one. This breaks the "chores actually completed
  rather than notices" contract.
- Fix: extract one `completeCareDuty(state, duty, workerId, clock, seed)` in
  `src/farmbench/engine/workforce.ts` and call it from both `runDutyRound` and
  `advanceStandingDuties`; it must post `spec.costCents` through `CARE_EXPENSE_ACCOUNTS[duty.task]`
  (reusing `pay`), and delegate herd effects to the same authorities as `husbandry_task`
  (`vaccinateHerd`, `recordStateDiagnostics`, `applyWoolClip`, disposal clock) instead of a bare
  `recordCareTask`. Refuse (or record `blocked`, not `present`) when cash is insufficient, with
  `enablingTool: 'borrow_operating_line'`.
- Positive regression: a `vet` duty with 20,000 c cash debits `veterinary` 15,000 and cash 15,000
  once, raises health by 5, and a same-day second round does not double-charge.
- Negative regression: with 0 c cash the Night round records no `present` completion, posts no
  care stamp, and emits an `INSUFFICIENT_FUNDS`-style notice; a `vaccinate` duty with a failed
  cold-chain draw grants no immunity.

## LW-02 (Medium) - Standing duties cannot be cancelled and a departed assignee no-shows forever

- Evidence: `manage_workforce` exposes hire, roster, spray_duty, run_round, gaps, spend_limit,
  specialty, status and certify - no cancel ([[src/farmbench/tools/registry/workforce.ts]] 30-285).
  `setStandingDuty` only adds or replaces ([[src/farmbench/engine/workforce.ts]] 312-390). A fired
  assignee remains in `assignees`; `careTaskBlocker` returns `OPERATOR_EXHAUSTED` and the Night
  pass records `DUTY_UNAVAILABLE` plus a `no_show` completion (689-720). `crewReadiness` filters to
  employed workers (observe-views.ts:3934), so the loop is invisible in observation.
- Impact: recurring wage docking, morale and reliability loss on an absent hand, care never
  delivered, and no in-game recovery except rebooking.
- Fix: add `action: 'cancel'` to `manage_workforce` backed by a new `removeStandingDuty(state,
  dutyId)` in `src/farmbench/engine/workforce.ts`; in `advanceStandingDuties`, when the rotated
  assignee is blocked by employment/availability, rotate to the next assignee and emit a
  `DUTY_UNAVAILABLE` alert that names the worker in `standingDutyAlerts`.
- Positive regression: a two-assignee duty with a fired first hand completes under the second.
  Negative regression: cancelling an unknown duty returns `NOT_FOUND` with unchanged state.

## LW-03 (Medium) - Night duty hours escape the single daily shift band

- Evidence: [[src/farmbench/engine/labor-system.ts]] 774-793 sets
  `bookedHours = max(operatorHoursWorkedOnDay, orderHours + dutyHours)` instead of the day's sum,
  and `advanceStandingDuties` never calls `workerWithinDailyShiftCap`. Fatigue is added by both
  `dailyLaborCycle` (172-205) and `updateWorkerDay` (158-190) for the same hours. When
  `dutyHours > shiftHours`, `updateWorkerDay` pays its own 1.5x overtime on top of the cycle's
  premium.
- Impact: multiple duties can be stacked past the 1.5x cap (up to 16 duties x task hours), wages are
  overpaid, and fatigue is double-counted.
- Fix: sum the day (`operatorHoursWorkedOnDay + dutyHours`), cap it with
  `worker.shiftHours * DAILY_SHIFT_CAP_MULTIPLIER`, price straight and overtime pay exactly once
  (extend `dailyLaborCycle` to return the unaccrued straight pay), and let it be the sole fatigue
  writer for the Night duty hours.
- Positive regression: 8 order hours + 4 duty hours caps at 12 and pays exactly 4 hours at 1.5x
  once. Negative regression: 16 x 2 h duties on one hand settle at the cap with `excessHoursIgnored`
  reported and no extra fatigue.

## LW-05 (Medium) - The `livestock` role carries no livestock capability

- Evidence: `role` is read only for the foreman checks and readouts
  ([[src/farmbench/engine/delegation.ts]] 63, [[src/farmbench/engine/scheduler/index.ts]] 315,
  [[src/farmbench/engine/worker-performance.ts]] 210); the live livestock gates are
  specialty-based (`SPECIALTY_FOR_CARE_TASK`, `SPECIALTY_TASK_REQUIREMENTS`,
  `SPECIALTY_FOR_OPERATION`), and `setWorkerSpecialty` never checks role
  ([[src/farmbench/engine/workforce.ts]] 959-980). The `field` band floor is 1,500 c/hr versus
  1,600 for `livestock` (labour.json:3-24).
- Impact: the audited entity's role string is a wage label only; an agent can hire a `field` hand,
  assign `stockperson`/`milker`, and do every livestock chore at a lower band, so the `livestock`
  identity is not economically or functionally distinct.
- Fix: either bind specialties to compatible roles in `setWorkerSpecialty` via a
  `SPECIALTY_ALLOWED_ROLES` map in `src/farmbench/engine/workforce.ts`, or document explicitly that
  role is only a wage band and remove the livestock-specific expectation from the catalog.
- Positive regression: hiring `field` + `stockperson` is refused with a specific code.
  Negative regression: `livestock` + `stockperson` at skill 0.5 succeeds.

## LW-04 (Low) - Night premium/exposure are not phase-bound and `night_work` is the outdoor window

- Evidence: `TASK_KIND_SPECS.night_check/lambing_watch.nightPremiumMultiplier = 1.25`
  (task-assignments.ts:63-78) is applied unconditionally in `planChore` (1076-1080), and
  `nightWorkExposure` is incremented on assignment (labor.ts:1392-1417).
  `workWindowOperationForOrder('night_work')` returns `'outdoor'` (work-windows.ts:331-338).
- Impact: the premium is attached to the chore kind rather than to when the work runs, and the
  night window has no night-specific restriction.
- Fix: make the premium and exposure conditional on an explicit `runsAtNight` fact (the chore kind
  is night work, or a new `scheduledPhase` argument), and give `night_work` its own case in
  `workWindowOperationForOrder`.
- Positive regression: a `night_check` booked for tonight pays the premium once and adds one
  exposure. Negative regression: a daytime `water_round` pays none.

## LW-06 (Low) - Hire-market candidates are role-agnostic

- Evidence: [[src/farmbench/engine/labour-management.ts#hireMarketCandidate]] 717-770 draws skill,
  reliability and ask from seed/season/week/slot only; the role is not an input, and the ask is
  clamped into the role band at hire (labor.ts:461-476).
- Impact: a livestock hire is not actually drawn from a livestock market; the same candidate can be
  hired into any role at different bands.
- Fix: include the role (or a role-weighted coordinate) in the RNG coordinate in
  `hireMarketCandidate` and in `hireMarketPoolSize`.
- Positive regression: two roles in the same week see different candidate asks. Negative
  regression: the same role/index remains deterministic across calls.

## LW-07 (Low) - Wage band enforced only at hire; raises can exceed it

- Evidence: `pay_bonus` writes `hourlyWageCents` from `raiseEffect` with only positivity checks
  ([[src/farmbench/tools/registry/labor.ts]] 2017-2053;
  [[src/farmbench/engine/task-assignments.ts#raiseEffect]] 613-630). `WAGE_OUT_OF_BAND` exists only
  in `hire_worker` (labor.ts:487-496).
- Impact: the published livestock band 1600-2800 is not an invariant of the employed wage.
- Fix: clamp or reject raises past `ROLE_WAGE_BAND[worker.role]`'s catalog band in `pay_bonus`, with
  the band and the enabling action echoed.
- Positive regression: a raise that would exceed 2,800 is clamped with `ignoredArgs`.
  Negative regression: a raise within the band applies exactly.

## LW-08 (Low) - Duty attendance never reaches the performance score

- Evidence: `advanceStandingDuties` writes reliabilityScore and morale only (workforce.ts:732-800);
  [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] folds only
  lifecycle tickets (270-330), and `workerSkillFactor` reads `performanceScore`
  (workforce.ts:1160-1165).
- Impact: a hand that no-shows its duties keeps a neutral performance score and full skill factor.
- Fix: fold `DutyCompletionRecord` statuses into the same rolling score in
  `advanceWorkerPerformanceNight` (e.g., a no_show as a failed sample).
- Positive regression: three no-shows lower `performanceScore` and `workerSkillFactor`.
  Negative regression: all-present duties leave the score at its EWMA.

## LW-09 (Low) - `rest_worker` books a rest night for a rested hand

- Evidence: `restNights = max(1, ceil((fatigue - 89) / 12))` with no `fatigue >= 90` check
  ([[src/farmbench/tools/registry/labor.ts]] 856-866).
- Impact: a hand with fatigue 20 can be taken off duty for a night (and gains morale), which is not
  what the tool advertises.
- Fix: return `VALIDATION_ERROR` with the fatigue readout when `worker.fatigue < 90`, or clamp to 0
  rest nights.
- Positive regression: fatigue 92 books one night. Negative regression: fatigue 20 is refused.

## LW-10 (Low) - `StandingDutyRecord.phase` is dead

- Evidence: written as `'morning'` in `setStandingDuty` (workforce.ts:365) and never read; duties
  execute in the Night pass (delegation.ts:433).
- Impact: misleading schema; an agent that books a "morning" duty actually gets a Night round with
  night-stamped care records.
- Fix: either honour `phase` when selecting the duty's execution window, or remove the field from
  `StandingDutyRecord` and the invariant.
- Positive regression: a morning duty is recorded at morning. Negative regression: a night duty is
  not.

## LW-11 (Low) - Approved time off skips that Night's wage settlement

- Evidence: the `timeOffDays > 0` branch returns before `settleWorkerPay`
  ([[src/farmbench/engine/labor-system.ts]] 745-772), so the hand's accrued pay is not added to
  `wagesPayableCents` and the payroll deadline does not age on it.
- Impact: payroll understates the bill while a hand rests; the pay is not lost, only delayed.
- Fix: settle the accrued pay before the time-off branch (or include resting hands in the
  `wagesPayable` fold).
- Positive regression: a resting hand with 3,200 c accrued adds it to `wagesPayable` that Night.
  Negative regression: a fully settled hand adds 0.

## LW-12 (Low) - Duty-completion rows are not structurally validated

- Evidence: [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] 1616-1646
  checks caps, unique ids, duty fields and known specialties, but not that a completion's `status`
  is `present|late|no_show`, that its `dutyId` exists, or that its `workerId` is a real worker.
- Impact: a corrupt completion row passes `assertStateInvariants` and silently affects rotation
  counts and observation.
- Fix: validate the status enum, duty-id membership and worker-id membership in the same function.
- Positive regression: a forged `status: 'maybe'` completion fails the Night invariant. Negative
  regression: a legitimate no_show row validates.
