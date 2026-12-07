# Stages 1-3: specialty identity, assignment quality, skills

Covers section-3 stages 1-3 for the `milker` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `manage_workforce action=specialty` (`workerId, specialty`) | workforce entry 98.1, phase M/A/E | `setWorkerSpecialty` | writes `workerSeams[].specialty` | `SPECIALTY_FOR_OPERATION.milking` consumes it | `workerSeams` | `status` action returns specialty + minSkill | none | `workforce.ts:943-964`, `scheduler/index.ts:261`, `:330-358` | source-verified |
| 1 | `hire_worker` (`role`) | labor entry | hire handler | `WorkerState.role` | n/a | `labour.workers` | role echo | hiring fee | `labour-management.ts:123-145` | source-verified |
| 2 | `manage_livestock collect` (dairy milk) | livestock entry | `collectLivestock` | milk lot, SCC, tank, withdrawal gates | parlor capacity reserve | `herd.milkingsToday`, `scc`, tank, parlor session | block reason + enabling tool | milk lot value | `tools/livestock/registry-livestock.ts:1172-1734` | source-verified |
| 2 | `assign_task kind=milking` | labor entry | `planChore` | task ticket | n/a | `taskAssignments` | task queue | pay | `task-assignments.ts:765-909` | source-verified |
| 3 | `train_worker` / `manage_workforce action=certify` | labor / workforce | `trainWorker`, `attemptCertification` | skill + cert | n/a | `WorkerState.skill`, `certifications` | codes | $125 / $60 | `labour-management.ts:114-120`, `workforce.ts:970-1124` | source-verified |

## Trace notes

- **Specialty definition.** `WORKER_SPECIALTIES.milker = { label: 'Milking and parlor care', minSkill: 0.5 }`
  (`workforce.ts:29-38`). It is not a member of `WorkerRole` (`labour-management.ts:123-128`), so no
  hire path creates a `milker` role; `hire_worker` stores roles like `livestock`.
- **Assignment floor.** `setWorkerSpecialty` refuses skill < 0.5 with `SKILL_TOO_LOW`
  (`workforce.ts:943-964`); the result persists on the worker seam and `status` reports it
  (`tools/registry/workforce.ts:235-261`).
- **Operational effect.** `SPECIALTY_FOR_OPERATION.milking = 'milker'` (`scheduler/index.ts:261`)
  and `operatorQualifiedForOperation` requires that exact specialty plus the 0.5 floor
  (`:330-358`).
- **No separate wage band.** The only bands are machinery/field/livestock/logistics
  (`catalog/data/labour/labour.json:3-24`). The milker is paid from the underlying hired role's band
  via `settleWorkerPay` (`labor.ts:351-393`).
- **Skills and training.** `workerSkillFactor` applies to milk settlement
  (`registry-livestock.ts:1714`, `workforce.ts:1127-1146`); `trainWorker` and
  `attemptCertification` raise skill and grant certs (`workforce.ts:970-1114`).

## Stage verdicts

- Stage 1: **Fully functional** (source-verified definition, floor, persistence, operational map).
- Stage 2: **Partially functional** (parlor collect enforces the specialty; the `assign_task`
  milking path does not - MK-01).
- Stage 3: **Fully functional** (source-verified skill factor, training and certs).
