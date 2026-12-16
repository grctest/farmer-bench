# Stage 2 - Specialties

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_workforce action=specialty {workerId, specialty}` registered once. |
| Reachable | pass | Requires an employed worker; the specialty id is closed by `WORKER_SPECIALTIES`. |
| Executed | pass | `src/farmbench/engine/workforce.ts#setWorkerSpecialty` records the specialty on `workerSeams`. |
| Effective | pass | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` maps operations to specialties and requires the exact one; `workerSkillFactor` scales output. |
| Observable / recoverable | pass | A skill floor rejection names `train_worker` as the recovery path. |
| Settled / durable | pass | Seam persists on the worker record. |
| Repeatable / economical | pass | Reassignment is supported. |

## Trace

- Tool: `manage_workforce {action:'specialty'}`.
- Engine: `setWorkerSpecialty`, `WORKER_SPECIALTIES`, `workerSkillFactor`.
- Scheduler consumer: `operatorQualifiedForOperation`, `SPECIALTY_FOR_OPERATION`.
- Persisted state: `workerSeams`.
- Observation/alert: gaps view.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
