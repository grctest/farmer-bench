# Stage 2: Specialties

## Verdict

**Partially functional.** Specialty assignment enforces a skill floor and the floor is re-applied by the scheduler at activation, so a failed assignment cannot be bypassed by later delegation.

## Public surface and trace

- **Public tool / action:** manage_workforce action=specialty with workerId/worker_id and specialty
- **Exact schema / aliases:** specialty id closed over WORKER_SPECIALTIES; workerId aliases.
- **Registration & availability predicate:** workforceToolEntries; registry workforce.ts:75, :216.
- **Handler:** setWorkerSpecialty (workforce.ts:931) checks skill >= minSkill (:942).
- **Engine mutation:** Writes worker seam specialty; no fee.
- **Scheduler / Night caller:** operatorQualifiedForOperation re-checks floor (scheduler/index.ts:355-360).
- **Persisted state & invariants:** workerSeams.specialty.
- **Observation / alert:** Rejection names enablingTool manage_workforce/train_worker.
- **Ledger / NAV settlement:** No immediate cash; quality factor affects completion.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One entry (source-verified). |
| Reachable | Employed worker (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Assignment affects qualified capacity (source-verified). |
| Observable | Recovery via train_worker (source-verified). |
| Settled | No fee (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| WORKER_SPECIALTIES floors authoritative at assignment and activation | source-verified | workforce.ts:29, :942; scheduler/index.ts:355-360 |
| workerSkillFactor consumed by crop completion | source-verified | crop-completion.ts:1363, :2171 |

## Notes

No additional stage-specific notes.
