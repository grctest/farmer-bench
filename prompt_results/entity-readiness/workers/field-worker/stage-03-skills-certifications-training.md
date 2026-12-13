# Stage 3 — Skills, certifications and training

Training raises skill with a real cost and persisted gain, and the 0.5 floor is consumed by the scheduler. Specialties and certifications apply only where a field task needs them.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Skill factor | `workerSkillFactor` (`workforce.ts:1158-1185`) |
| Training | `trainWorker` (`labour-management.ts:514`); cost 12,500¢, gain 0.1, ceiling 2 (`labour-management.ts:117-130`) |
| Cert exam | `CERT_EXAM_IDS`/`attemptCertification` (`workforce.ts:55-62`), 6,000¢ |
| Specialty | `WORKER_SPECIALTIES` (`workforce.ts:39-45`), `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:252-270`) |
| Min skill consumed | `FIELD_WORK_MIN_SKILL` re-exported by `scheduler/index.ts:246`; `TASK_KIND_SPECS.minSkill` |
| Persistence | `WorkerState.skill/training/certifications` (`labor.ts:80-99`) |

## Trace

- Public action: `manage_workforce` (train/exam), binding.
- Handler/engine: workforce; scheduler.
- Engine mutation: `skill`, `training`, `certifications`.
- Scheduler/Night: qualification.
- Persisted state/invariants: worker invariants.
- Observation/alert: workforce status.
- Ledger/NAV: training cost.
- Evidence: source-verified.

## Findings

- **FW-03 (Low):** the 0.5 floor is not universal across paths: chores priced by `TASK_KIND_SPECS` (e.g., `water_round` minSkill 0.3, `task-assignments.ts:85-90`) can bind a worker below 0.5, while work orders cannot (`scheduler/index.ts:335`). The contract's "an under-skilled worker cannot be bound" holds only for the work-order path.

## Verdict

**Fully functional.**
