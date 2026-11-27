# Findings and fixes — stockperson audit

Ranking: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift. All findings are **source-verified**; none is runtime-probed.

Counts: Critical 0, High 5, Medium 4, Low 3.

---

## SP-01 — High — `SPECIALTY_FOR_OPERATION` has no stockperson binding; no stock work-order operations exist

**Claim.** The design expects `SPECIALTY_FOR_OPERATION` to map stock-handling operations to the specialty. In source the map (`engine/scheduler/index.ts:209-228`) contains only `spray_hand` and `machine_operator` entries, and `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts:16-39`) contains only crop/field operations. `delegateWorkOrder` (`engine/delegation.ts:443`) therefore cannot bind a stock operation. Stockperson's real operational reach is via `SPECIALTY_TASK_REQUIREMENTS`/`specialtySkillFactor` (`task-assignments.ts:404-428`) and invasive-procedure gating (`routine-husbandry.ts:116-132`), neither of which is a work order.

**Fix.** Either (a) add stock operations (`stock_check`, `drench`, `hoof_trim`) to `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:16`) and map them to `'stockperson'` in `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:209`), with capacity handlers in `scheduler/index.ts#runScheduler`; or (b) correct `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` and `lat.md/scheduler.md` to state that stock work binds through `assign_task` chores, not work orders. Do not add a `stockperson` role string.

**Positive regression.** A `livestock` worker with `specialty='stockperson'` can be bound via `delegate_work_order` to a `stock_check` order and the Night scheduler posts its care/procedure effect; `operatorQualifiedForOperation` returns true.

**Negative regression.** A worker with `specialty='machine_operator'` or no specialty is rejected `OPERATOR_NOT_QUALIFIED` for a stock order; no order is created and no supplies/health state are mutated.

---

## SP-02 — High — Missing stockperson specialty is a silent 0.9x penalty, not a blocking rejection

**Claim.** `SPECIALTY_TASK_REQUIREMENTS` maps `night_check`, `lambing_watch`, `feeding_assist` to `stockperson` (`task-assignments.ts:404-413`), but `specialtySkillFactor` returns `1 - 0.1` for a wrong/absent specialty (`:419-428`) and feeds only `gradeTaskWork` (`:831-842`). A sub-specialty worker can therefore take a stock chore and produce `fair`/`poor` work rather than being blocked with a specific code. `setWorkerSpecialty` does enforce the 0.5 skill floor (`workforce.ts:514-516`), but specialty assignment itself is not a gate on chores.

**Fix.** In `engine/task-assignments.ts#planChore` (`:673`), before the attendance roll, if `SPECIALTY_TASK_REQUIREMENTS[kind]` is defined and `seam?.specialty !== required`, return `{ ok:false, code:'OPERATOR_NOT_QUALIFIED', data:{ kind, workerId, requiredSpecialty } }`. Keep `specialtySkillFactor` for the qualified case only, and surface the enabling tool `manage_workforce` in the rejection data. Apply the same gate in `registry/labor.ts#assign_task` handler (`:821`) so no task record is appended on rejection.

**Positive regression.** A skilled worker assigned `stockperson` via `manage_workforce(action='specialty')` binds `night_check` and receives a `good`/`fair` grade with the +0.1 specialty factor.

**Negative regression.** A worker with no specialty (or `machine_operator`) attempting `lambing_watch` gets `OPERATOR_NOT_QUALIFIED`; no task assignment, no pay/fatigue mutation, no herd-health outcome is produced.

---

## SP-03 — High — Failed critical health review is unrecoverable but advertised as recoverable

**Claim.** `settleWorkerPay` emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` (`engine/labor.ts:156-165`), and `get_worker_performance` repeats `enablingTool: 'verify_task'` for failed tasks (`registry/labor-performance.ts:123-142`). But `advanceDelegationNight` fails unreviewed critical work to `status='failed'` (`delegation.ts:258-280`), and `verifyTask` rejects `status='failed'` as `TASK_NOT_REVIEWABLE` (`delegation.ts:203-210`). Withheld wages (`failedReviewWithholdingCents`, `labor.ts:169-188`) therefore have no live release path; `reinstruct_task` also applies only to non-terminal tickets.

**Fix.** In `delegation.ts#verifyTask` (`:203-210`), allow an owner reviewer (`reviewerId === ORG_OWNER_ID`) to re-open a `failed` critical task: set `status='accepted'`, `reviewState` from `outcome`, `reviewSource='manager'`, and clear the worker's withheld amount when the outcome is `ok`. Alternatively, introduce a dedicated `reinstate_task` tool and change the two notices' `enablingTool` to it. Add an invariant that `withheldPayCents` is zero once the underlying failed task is reviewed.

**Positive regression.** After a night `lambing_watch` task fails unreviewed and pay is withheld, an owner calls `verify_task(outcome='ok')`; task becomes `verified`, the withholding is released at the next `pay_payroll`, and the notice/alert clears.

**Negative regression.** A non-owner or a foreman who is not the task manager cannot re-open a failed task (`MANAGER_NOT_FOREMAN`/`NOT_TASK_MANAGER`), and no cash is released; a still-unreviewed task keeps its withholding and does not mint money.

---

## SP-04 — High — Caller-controlled FEC readings override persisted diagnostics in drench decisions

**Claim.** `manage_herd_work(action='drench')` derives `fecEpg`/`daysSinceFec` from persisted `healthProgramme.fec` results/parasite programme (`registry/herd-work.ts:24-75,147-153`) but lets caller-supplied values win. `runDrenchDecision` consumes them directly in `drenchEfficacy` (`engine/herd-work.ts:342-348`), which sets resistance pressure, treatment and a 56-tick withdrawal (`:356-375`). A caller can forge a reading to force or skip a drench, bypassing the persisted truth that the tool otherwise computes.

**Fix.** In `registry/herd-work.ts:148-153`, ignore caller `fecEpg`/`daysSinceFec` and always pass `derived?.fecEpg ?? 0` / `derived?.daysSinceFec ?? 99`; if either is absent, return `PRECONDITION_FAILED` with `enablingTool: 'run_herd_diagnostic'` instead of synthesizing zero/99. Echo supplied values in `ignoredArgs` as other state-derived handlers do (`registry/herd-health.ts:69-70`).

**Positive regression.** With a scheduled `fec` diagnostic on record, `drench` uses that result; a caller sending `fecEpg:9999` sees the value listed in `ignoredArgs` and the same resistance/treatment outcome as without it.

**Negative regression.** With no FEC diagnostic or parasite programme, `drench` returns `PRECONDITION_FAILED` naming `run_herd_diagnostic`; no session completion, treatment or withdrawal is recorded.

---

## SP-05 — Medium — Observation omits the assigned specialty, duty/diagnostic detail and stock-chore qualifications

**Claim.** `CrewReadinessObservation` (`engine/observe.ts:733-752`) and its builder (`observe-views.ts:1917-1937`) expose role, skill, fatigue, certifications, `qualifiedOperations` (field work orders only), manager, morale and performance, but not `specialty`, not hours/duties done, and not diagnostic readings. An agent cannot tell whether the stockperson assignment succeeded or which stock chores it enables.

**Fix.** Add to `CrewReadinessObservation` (`observe.ts:733`): `specialty: WorkerSpecialtyId | null`, `stockChoresQualified: readonly TaskKind[]` (derived from `SPECIALTY_TASK_REQUIREMENTS`), `dutyCount`/`overdueDutyIds` (from `standingDutiesFor`), and `lastHoursWorked` (from `taskAssignments.hours`). Build them in `observe-views.ts:1920-1935`. Keep first-paragraph payload bounded per `lat.md/tools.md`.

**Positive regression.** After `manage_workforce(action='specialty')`, the next `get_observation` crew entry shows `specialty:'stockperson'` and lists `night_check`, `lambing_watch`, `feeding_assist` as qualified chores.

**Negative regression.** Before assignment (or after a sub-0.5 worker is rejected), the view shows `specialty:null` and no qualified stock chores, with an `enablingTool:'manage_workforce'` hint on the corresponding duty alert.

---

## SP-06 — Medium — Due herd-health alerts have no enabling tool

**Claim.** `herdHealthAlerts` (`herd-health-programme.ts:377-389`) returns `id`, `kind`, `message` (`fec overdue Nd on H`) and severity, without `enablingTool`. The generic inference in `observe-views.ts:2164-2174` only extracts `call X` from message text or sales-specific hints, so the agent sees a looming health issue but not `run_herd_diagnostic`.

**Fix.** Add `enablingTool: 'run_herd_diagnostic'` to each alert object in `herd-health-programme.ts#herdHealthAlerts`, and include the herd id and task kind in structured `data` fields. Mirror the fix for `standingDutyAlerts` (`workforce.ts:421`) with `manage_workforce`.

**Positive regression.** When a `fec` task passes its interval, the observation alert carries `enablingTool:'run_herd_diagnostic'`; calling it with the named `herdId`/`kind` clears the alert and updates coverage.

**Negative regression.** When no task is due, no such alert appears; a wrong `kind` is rejected `UNKNOWN_TASK` without charging a diagnostic fee.

---

## SP-07 — Medium — Stock chores bypass capacity accounting and duty hours are not budgeted

**Claim.** `capacityResourcesForState` (`scheduler/capacity.ts:80-109`) derives crew slots only from headcount and the serviceable fleet; `createLaborSystem` builds `hoursByOperator` only from active/paused work orders (`labor-system.ts:634-648`), defaulting every other hand to 1 hour/day (`:734`). `setStandingDuty` accepts only `CareTask`s (`workforce.ts:184-243`), so BCS scoring, FEC drench and footbath/shear relief have no standing-capacity seam. This is documented in `lat.md/scheduler.md` but means the stockperson's actual chores are not budgeted by the scheduler.

**Fix.** Either (a) record `planChore`'s `effectiveHours` into a per-worker daily `choreHours` seam and include it in `hoursByOperator` and `get_action_capacity`; or (b) add a `dutyKind:'health'|'fec'|'footbath'` field to `StandingDutyRecord` with a dedicated tool path. At minimum, document the caveat in `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` as advisory-only.

**Positive regression.** A stockperson with a 4h `lambing_watch` chore and a 2h `night_check` shows 6 consumed hours in `get_action_capacity` and accrues 12 fatigue points from `fatigueGain`.

**Negative regression.** With no bound chore or work order, the worker's default remains 1 hour and fatigue does not rise; a second idle worker does not create phantom capacity.

---

## SP-08 — Medium — No vet/vaccinate certification in `CERT_EXAM_IDS`; vet/vaccinate duties are skill-only

**Claim.** `CERT_EXAM_IDS` (`workforce.ts:642-647`) is `sprayer_applicator, wps_handler, cdl, equipment_training`. `HEALTH_TASKS` gates `vaccinate` (0.4), `preg_check` (0.6), `fec` (0.5), `scc` (0.6) on skill alone (`herd-health-programme.ts:22-54`) and vaccination runs through `vaccinateHerd` (`:245-268`) with no cert check. The prompt's requirement that `attemptCertification`/`CERT_EXAM_IDS` grant any vet/vaccinate certs the duties require is therefore unmet.

**Fix.** Add `vet_assistant` (or `vaccinator`) to `CERT_EXAM_IDS` (`workforce.ts:642`), price it through the existing `attemptCertification` flow, and require it for `kind==='vaccinate'|'preg_check'` in `runHealthDiagnostic` (`herd-health-programme.ts:161`) with code `CERT_REQUIRED`. If the product decision is that no vet cert is required, document that explicitly in `lat.md/livestock-systems.md#Preventive herd health`.

**Positive regression.** A worker who passes the `vet_assistant` exam can run `vaccinate` and `preg_check`; the resulting `vaccinateHerd` effect and vet-fee ledger posting occur.

**Negative regression.** A worker without the cert gets `CERT_REQUIRED`; no diagnostic fee is charged and the herdHealth programme task stays due.

---

## SP-09 — Low — Wage band validation ignores the hired role's published band

**Claim.** `hire_worker` validates `hourlyWageCents` against `min`/`max` of all catalog bands (1500–3200) instead of the chosen role's band (`registry/labor.ts:175-189`; `catalog/data/labour/labour.json`: livestock 1600–2800). `settleWorkerPay` pays the stored wage with no band lookup (`labor.ts:125`). A `livestock` worker — the normal stockperson holder — can be hired at 1500c/h below its band floor.

**Fix.** In `registry/labor.ts:176-186`, select the band whose `skill` matches `role` (map `operator|field|livestock|logistics`; foreman inherits the highest), reject outside that band with `WAGE_OUT_OF_BAND`, and echo the band id in the result. Keep the global min/max only as a fallback when the catalog is absent.

**Positive regression.** Hiring a `livestock` worker at 2000c/h succeeds and the band id `livestock` appears in the result.

**Negative regression.** Hiring the same role at 1500c/h is rejected `WAGE_OUT_OF_BAND` with `min:1600,max:2800`; no worker is added and no hiring cost is charged.

---

## SP-10 — Low — `WorkerState.reviewState` is a dead field

**Claim.** `WorkerState.reviewState` (`engine/labor.ts:45-49`) is read by `settleWorkerPay` (`:131`) but no source file assigns it; all live review state lives on `TaskAssignmentState.reviewState` (`delegation.ts:227,278`). The branch is unreachable from current code.

**Fix.** Either remove `reviewState`/`failedCriticalPayCents` from `WorkerState` and rely solely on `failedReviewWithholdingCents` (`labor.ts:169`), or have `verifyTask` mirror the outcome onto the worker seam when closing a task. Update `WorkerPaySettlement` docs accordingly.

**Positive regression.** After a `verify_task(outcome='bad')`, the worker seam reflects `reviewed_bad` and the next settlement withholds the documented amount.

**Negative regression.** With no reviewed tasks, `settleWorkerPay` releases all accrued wages and produces no `CRITICAL_TASK_REVIEW_FAILED` notice.

---

## SP-11 — Low — `night_work` exposure is owner-scoped, not a hired-stockperson attribute

**Claim.** `assign_task(kind='night_check'|'lambing_watch')` records `resolveOwnerExposure(... kind:'night_work', guarded ...)` (`registry/labor.ts:945-959`), and `blockedCapabilitiesFor` maps `night_work` to an **owner** capability (`labor-system.ts:212-230`) that the dispatcher blocks through `OWNER_CAPABILITY_TOOLS` (`dispatcher.ts:1037-1071`). The hired worker's night work is tracked only through chore `fatigueGain` and morale cost (`task-assignments.ts:804,827-830`); there is no worker-level night exposure/capability seam.

**Fix.** Add an optional `nightExposureCount` to `WorkerSeamState`, increment it in the two night-chore branches of `assign_task`, and surface it in `CrewReadinessObservation` (SP-05). Keep owner exposure as a separate, explicitly owner-scoped seam.

**Positive regression.** A worker who completes three `night_check` chores shows `nightExposureCount:3` and elevated fatigue in the next observation.

**Negative regression.** A day-only chore such as `water_round` leaves `nightExposureCount` unchanged and adds no night morale cost.

---

## SP-12 — High — Core stock-health tools do not bind a worker or specialty

**Claim.** `manage_herd_work` (`registry/herd-work.ts:88-190`), `performSpeciesChore` (`registry/species-husbandry.ts:51`, engine `:169-186`) and several `manage_livestock_husbandry` actions operate directly on herd state with no `workerId`, skill or specialty check. `run_herd_diagnostic` does derive skill from `operatorId` (`registry/herd-health.ts:67-68`) but does not check availability or specialty. Thus a benchmark farmer can perform BCS tracking, FEC drench, hoof/shear relief and species chores without any stockperson assignment — the specialty is not required for the entity's core duties.

**Fix.** Add an optional `operatorId` to each handler, derive skill with `routineOperatorSkill` (`routine-husbandry.ts:103`), gate with `workerAvailable` (`labor.ts:191`) and `seam.specialty === 'stockperson'` where the duty is stock handling, and echo caller-supplied `skill` in `ignoredArgs`. Return `OPERATOR_NOT_QUALIFIED` with `enablingTool:'manage_workforce'` on failure, before any ledger posting or herd mutation.

**Positive regression.** A rested, employed stockperson operator runs `drench` and `perform_species_chore`; costs post, treatments/resistance update and results show the operator id.

**Negative regression.** An injured worker or a worker without the specialty is rejected before mutation; no fee is charged, no treatment/withdrawal is recorded and the herd state hash is unchanged.
