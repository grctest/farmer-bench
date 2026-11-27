# Stage 2 — Best and worst assignment and working conditions

**Verdict:** Partially functional. Skill floor, fatigue and no-show mechanics are real, but the "missing specialty blocks the operation with a specific rejection" behavior is not; a non-specialist silently takes a 0.9x quality penalty instead.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `manage_workforce(action='specialty')` and `hire_worker`/`train_worker` are registered once with closed schemas | `registry/workforce.ts:30`; `registry/labor.ts:94,1718` | source-verified |
| Reachable | Pass | Assignment and training available in M/A/E; training requires an employed worker and cash | `registry/labor-training.ts:26-60`; `registry.ts:498` | source-verified |
| Executed | Pass | `setWorkerSpecialty` rejects `SKILL_TOO_LOW`; `planChore` rejects sub-`minSkill` and `NEEDS_SUPERVISION` below escalation threshold | `engine/workforce.ts:514-516`; `engine/task-assignments.ts:709-739` | source-verified |
| Effective | Fail | A missing specialty never blocks `night_check`/`lambing_watch`/`feeding_assist`; `specialtySkillFactor` returns `0.9` | `engine/task-assignments.ts:419-428`; SP-02 | source-verified |
| Observable + recoverable | Partial | Rejections are specific (`SKILL_TOO_LOW`, `INSUFFICIENT_SKILL`, `NEEDS_SUPERVISION`, `OPERATOR_EXHAUSTED`), but specialty state is hidden from observation | `registry/workforce.ts:143-147`; `registry/labor.ts:775-795`; `observe.ts:733-752` | source-verified |
| Settled + durable | Pass | Fatigue/pay/morale from chores persist on `WorkerState`; seam reliability persists | `registry/labor.ts:960-979`; `engine/labor.ts:82-102` | source-verified |
| Repeatable + economical | Partial | Best/worst paths are structurally distinct; economics not probed | `engine/task-assignments.ts:794-842` | source-verified |

## Full trace

**Public tool / action + exact schema.** `manage_workforce` (`action='specialty'`, `workerId`, `specialty`) and `assign_task` (`action='assign'`, `kind`, `workerId|worker_id|operatorId`, `hours|duration`, `instructionText|instruction`, `targetId|herdId|fieldId`, `stopRule`, `escalationContact`, `managerId`) at `registry/labor.ts:728-736`. `train_worker` schema keys include `workerId`, `certification` (`input-schema-fallbacks.json`).

**Registration / availability predicate.** `manage_workforce` as stage 1. `assign_task` available only when external labour is allowed and at least one worker is employed (`registry/labor.ts:732-734`). `hire_worker` gated by `externalLaborAllowed` (`:98`). All registered once (`registry.ts:170-174,432-441`).

**Handler.** `assign_task` resolves worker, rejects `UNKNOWN_WORKER`, non-employed, `fatigue >= 90`, injury (`registry/labor.ts:769-795`), resolves manager/foreman authority (`:796-807`), then calls `planChore` (`:821-853`) with `skillFactor: workerSkillFactor(state, worker.id)` (`:851`).

**Engine mutation.** `planChore` (`engine/task-assignments.ts:673-846`): `INSUFFICIENT_SKILL` at `:709-719`, `NEEDS_SUPERVISION` at `:720-739`, attendance roll via `rollTaskAttendance` with `noShowProbFor` (`:760-767`), no-show yields zero hours/pay and `poor` work quality (`:768-786`), effective hours/vague/onboarding/late multipliers (`:794-798`), overtime at 1.5x (`:799-803`), `fatigueGain = effectiveHours * 2` (`:804`), night morale cost (`:827-830`), `gradeTaskWork` with `specialtyFactor: specialtySkillFactor(seam, kind)` (`:831-842`). The handler applies fatigue, pay and morale to the worker (`:960-970`).

**Scheduler/Night caller.** `rollWorkerReliabilityNight` (`task-assignments.ts:437`) folds duty attendance; `advanceDelegationNight` (`delegation.ts:237-283`) closes overdue tasks and fails unreviewed critical ones; both run from `runNightDomainPasses` (`labor-system.ts:583-613`).

**Persisted state + invariants.** `TaskAssignmentState` and `WorkerSeamState` in `state/foundation-seams.ts`; `assertDelegationState` (`state/invariants-extra.ts:483`) checks lifecycle bounds; `assertStandingDutiesState` (`:1103`) checks specialty enum.

**Observation / alert.** Notices `TASK_ASSIGNED`, `TASK_VAGUE`, `TASK_NO_SHOW` (`registry/labor.ts:979-994`), `DUTY_NO_SHOW`/`DUTY_LATE` (`workforce.ts:384-397`), `crew:review_backlog` alert (`observe-views.ts:2114-2125`). The crew readiness view still omits specialty (SP-05).

**Ledger / NAV settlement.** Chore pay accrues to `payAccruedCents` (`:968`), settles at Night to `wagesPayableCents` (`labor-system.ts:865-869`), posts to `labor` expense at `pay_payroll` (`labor-payroll.ts:89-105`). Health-quality downstream feeds NAV through `livestockNavValueCents` (`zone-observability.ts:304`) only where chores mutate herd state; chore work quality itself affects withheld pay, not NAV directly.

**Exact source symbols.** `engine/task-assignments.ts#planChore:673`, `#SPECIALTY_TASK_REQUIREMENTS:404`, `#specialtySkillFactor:419`, `#gradeTaskWork:522`, `#noShowProbFor:394`, `#rollWorkerReliabilityNight:437`; `engine/workforce.ts#setWorkerSpecialty:505`, `#workerSkillFactor:650`; `engine/labor.ts#updateWorkerDay:82`, `#workerAvailable:191`; `engine/labor-system.ts#createLaborSystem:623`.

**Evidence class.** All **source-verified**. No runtime probe: the actual realized distribution of good/fair/poor work for a fixed seed is not claimed.

## Findings

`SP-02` (High): missing specialty is a silent 0.9x quality penalty, not a blocking rejection. `SP-05` (Medium): specialty not observable. See [findings-and-fixes.md](findings-and-fixes.md).
