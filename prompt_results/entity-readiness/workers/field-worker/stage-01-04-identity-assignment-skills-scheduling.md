# Field worker stages 1–4: identity, assignment, skills, scheduling

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 1 — Identity, role string and how the agent hires it

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Valid role `field` | `hire_worker` (`tools/registry/labor.ts:341-354`) | source-verified |
| Field band 1500–2600 | `catalog/data/labour/labour.json:9-13` | source-verified |
| Role→band map | `ROLE_WAGE_BAND.field = 'field'` (`engine/labour-management.ts:139-145`) | source-verified |
| Band validated | `WAGE_OUT_OF_BAND` (`registry/labor.ts:478-484`) | source-verified |
| Distinct from other bands | machinery 1800–3200, livestock 1600–2800, logistics 1700–3000 (`labour.json:4-23`) | source-verified |
| Availability | `workerAvailable` (`engine/labor.ts:451-463`) | source-verified |
| No silent upgrade | `promote_worker` changes only to `foreman` (`registry/labor.ts:739-784`) | source-verified |

**Verdict: fully functional.**

## Stage 2 — Best and worst assignment and working conditions

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Skill floor at binding | `worker.skill < FIELD_WORK_MIN_SKILL` → false (`scheduler/index.ts:326`) | source-verified |
| Field chore specs | `TASK_KIND_SPECS` (`task-assignments.ts:59-169`) | source-verified |
| Vague instructions cost 1.5× | `VAGUE_HOURS_MULTIPLIER = 1.5`, `planChore` (`task-assignments.ts:202,934-938`) | source-verified |
| Fatigue formula | `fatigueGainForHours` = `min(100, 5*max(0,hours-8))` (`labor.ts:163-168`) | source-verified |
| Scouting floor | `scouting_transect.minSkill = FIELD_WORK_MIN_SKILL` (`task-assignments.ts:78-83`) | source-verified |

Best assignments (crop orders, scouting, irrigation, harvest support ≥ 0.5 with clear
instructions) and worst (sub-skill, vague, > 8 h) are both represented. `FIELD_WORK_MIN_SKILL` is a
shared constant (`labour-ramp.ts:13`) re-exported by the scheduler, so gating and chore specs cannot
drift.

**Verdict: fully functional.**

## Stage 3 — Skills, certifications and training

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Skill scales field work | `workerSkillFactor` (`workforce.ts:1127-1146`) | source-verified |
| Training cost + persisted gain | `trainWorker` (`labour-management.ts:514-541`), `TRAINING_COST_CENTS` (`:114`) | source-verified |
| Certs only where needed | `CERT_EXAM_IDS` (`workforce.ts:1117-1124`) | source-verified |
| Specialty floors | `WORKER_SPECIALTIES` (`workforce.ts:29-35`) | source-verified |
| Hard specialty gates | `stockperson` always (`task-assignments.ts:852-870`); `spray` with its certs (`:873-892`) | source-verified |
| Specialty grade adjustment | `specialtySkillFactor` (`task-assignments.ts:471-480`) | source-verified |

Certs are relevant only where a field task requires them. `SPECIALTY_TASK_REQUIREMENTS` is a hard
gate for `stockperson`, and `spray` is hard gated as well because `TASK_KIND_SPECS.spray` carries
`requiredCertifications` (`task-assignments.ts:114-120,873-892`). The other mapped entries adjust
grading (`task-assignments.ts:447-465,471-480`) (FLD-03).

**Verdict: fully functional.**

## Stage 4 — Scheduling, capacity and fatigue: the 14-day ramp

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Ramp window 14 | `ONBOARDING_RAMP_DAYS = 14` (`labour-ramp.ts:5`) | source-verified |
| Peak +2 days | `ONBOARDING_RAMP_PEAK_EXTRA_DAYS = 2` (`labour-ramp.ts:23,54-64`) | source-verified |
| 1.25× hours factor | `ONBOARDING_HOURS_MULTIPLIER = 1.25` (`labour-ramp.ts:20,87-95`) | source-verified |
| 1.5× vague (separate, multiplies) | `planChore` (`task-assignments.ts:934-938`) | source-verified |
| Ramp in crew capacity | `capacityResourcesForState` uses reciprocal of ramp factor (`capacity.ts:336-354`) | source-verified |
| Ramp persists across tick | `hiredDay`/`hiredYearIndex` on `WorkerState` (`registry/labor.ts:616-617`), `elapsedHireDays` (`labour-ramp.ts:33-51`) | source-verified |
| Fatigue `5×max(0,h−8)` | `updateWorkerDay` (`labor.ts:171-191`) | source-verified |
| Night recovery 12 | `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:323`), applied `labor-system.ts:99-109` | source-verified |

A capacity plan that ignores the ramp is visibly short because the crew-hours factor is the
reciprocal of the ramp multiplier and also folds in the vague-instruction share
(`capacity.ts:347-354`). Note the ramp is 14 days (16 in peak phases) and is skipped entirely once
`skill >= 0.8` (`labour-ramp.ts:54-64`) (FLD-01).

**Verdict: fully functional** for the mechanics; the "exactly 14 days, always" framing is imprecise.
