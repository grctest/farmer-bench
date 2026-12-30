# Stage 03 — Skills, certifications and training

## Scope

Verify `workerSkillFactor` scales field work and `trainWorker` raises skill with a real cost
and persisted gain, that `WORKER_SPECIALTIES` and `CERT_EXAM_IDS` matter only where a field
task needs them, that `FIELD_WORK_MIN_SKILL = 0.5` is consumed by `TASK_KIND_SPECS` /
scheduler, and that training has a real cost and a persisted skill gain.

## Evidence matrix

| Claim | Tool/symbol | Where | Result | Evidence |
|---|---|---|---|---|
| `train_worker` costs 12,500c and adds 0.1 skill | `TRAINING_COST_CENTS`, `TRAINING_SKILL_GAIN`, `trainWorker` | `labour-management.ts:523`; `labor-training.ts` | pass | source-verified |
| training persists | `training: { daysCompleted, lastTrainingYearIndex, lastTrainingDay }` | `WorkerState.training` | pass | source-verified |
| skill ceiling | `MAX_WORKER_SKILL = 2`, `math.min` in `trainWorker` | `labour-management.ts` | pass | source-verified |
| `workerSkillFactor` scales field work | `0.9 + performance*0.1 + skillBonus` × fatigue debit | `workforce.ts:1342`; caller `crop-completion-harvest.ts:1464` | pass | source-verified |
| specialties & their floors | `WORKER_SPECIALTIES`: machine_operator 0.6, spray_hand 0.6, milker/stockperson 0.5, flower_cutter 0.6 | `workforce.ts:42` | pass | source-verified |
| certification exam (paid, seeded) | `attemptCertification`, `CERT_EXAM_COST_CENTS`, `CERT_EXAM_IDS` | `workforce.ts`; `manage_workforce` `certify` | pass | source-verified |
| hiring cannot declare credentials | `hire_worker` rejects non-empty `certifications` at hire | `labor.ts` handler | pass | source-verified |
| specialty set requires `skill >= minSkill` | `setWorkerSpecialty` `SKILL_TOO_LOW` | `workforce.ts:1139` | pass | source-verified |
| `FIELD_WORK_MIN_SKILL` consumed by specs | see stage 02 | `task-assignments.ts` | pass | source-verified |

## Trace

- **Exposed:** `train_worker` (order 95, phase `*`), `manage_workforce`
  (specialty/certify/status).
- **Reachable:** employed worker + cash for the training fee/exam.
- **Executed:** `trainWorker` → `WorkerState.skill`; `attemptCertification` charges a
  seeded exam, sets a pass or a retry cooldown.
- **Effective:** skill participates in `workerSkillFactor` (harvest settlement), in
  `operatorQualifiedForOperation` (floor + specialty floor), and in
  `onboardingRampDays` (`skill >= 0.8` ends the ramp).
- **Observable:** readiness publishes `skill`, `specialty`, `certifications`,
  `certExamPassProbabilities`, `qualifiedOperations`.

## Findings

- None at this stage.

## Verdict

**pass** (source-verified).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
