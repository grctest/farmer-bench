# Stages 1-3: specialty identity, assignment quality, skills

Covers section-3 stages 1-3 for the `stockperson` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `manage_workforce action=specialty` | workforce entry 98.1 | `setWorkerSpecialty` | writes `workerSeams[].specialty` | `SPECIALTY_FOR_OPERATION`/care maps consume it | `workerSeams` | status action | none | `workforce.ts:943-964` | source-verified |
| 1 | `hire_worker` (`role=livestock` etc.) | labor entry | hire handler | `WorkerState.role` | n/a | `labour.workers` | role echo | hiring fee | `labour-management.ts:123-145` | source-verified |
| 2 | `husbandry_task` health duties | animal-care entry | care handler | care ledger, health | Night herd tick | `herd.care` | care ages | cost by account | `care.ts:58-166`, `workforce.ts:113-123` | source-verified |
| 2 | `manage_herd_work` mutating actions | livestock entry | herd-work handler | sessions, drench, trim | n/a | herd work sessions | `OPERATOR_NOT_QUALIFIED` | costs | `tools/registry/herd-work.ts:78-126` | source-verified |
| 3 | `train_worker` / `manage_workforce action=certify` | labor / workforce | `trainWorker`, `attemptCertification` | skill + cert | n/a | `WorkerState.skill`, `certifications` | codes | $125 / $60 | `labour-management.ts:114-120`, `workforce.ts:970-1124` | source-verified |

## Trace notes

- **Definition and floor.** `WORKER_SPECIALTIES.stockperson = { label: 'Stock handling and health', minSkill: 0.5 }`
  (`workforce.ts:29-38`). It is not in `WorkerRole` (`labour-management.ts:123-128`), so no hire
  path creates a `stockperson` role. `setWorkerSpecialty` enforces the 0.5 floor
  (`workforce.ts:955-957`) and persists on the seam.
- **Operational effect.** Health-sensitive care tasks map to `stockperson` (`workforce.ts:113-123`),
  and the roster path checks the map through `careTaskBlocker` (`:236-264`). `SPECIALTY_TASK_REQUIREMENTS`
  maps `night_check`, `lambing_watch` and `feeding_assist` to `stockperson`
  (`task-assignments.ts:453-465`).
- **No separate wage band.** The catalog has no stockperson band (`labour.json:3-24`); pay comes
  from the underlying hired role through `settleWorkerPay` (`labor.ts:351-393`).
- **Skills and training.** `trainWorker` and `attemptCertification` raise skill and grant certs,
  including `livestock_safety` and `vet_assistant` (`CERT_EXAM_IDS`, `workforce.ts:1117-1124`).

## Stage verdicts

- Stage 1: **Fully functional** (source-verified definition, floor, persistence).
- Stage 2: **Partially functional** (specialty enforced for care tasks and herd work, but not for
  quarantine/disposal/non-invasive procedures - SP-01).
- Stage 3: **Fully functional** (source-verified skill, training, certs).
