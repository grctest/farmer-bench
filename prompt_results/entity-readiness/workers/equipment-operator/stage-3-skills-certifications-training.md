# Stage 3: Skills, certifications and training

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill band/default | `hire_worker` validates 0.3–2, default 1 (`tools/registry/labor.ts:366-400`) | source-verified | persisted on `WorkerState.skill` |
| Skill scales work | `workerSkillFactor` (`workforce.ts:1114`) | source-verified | harvest settlement consumes it |
| Training | `trainWorker` (`labour-management.ts:514`), gain 0.1, cap 2 (`:114-120`) | source-verified | persisted skill increase |
| Earned certs | `attemptCertification` (`workforce.ts:957`), `CERT_EXAM_IDS` (`:1104`), cost 6000c (`:48`) | source-verified | paid seeded exam grants real certs |
| Specialty consumption | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:31`), `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:234`) | source-verified | floor enforced at `:355-360` |
| Missing cert blocks spray | `scheduler/index.ts:372-377` | source-verified | failure, not warning |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `manage_workforce`, `hire_worker`, `coach_worker` registered once; cert declaration at hire rejected (OPE-02 fixed). |
| Reachable | Operator employed; cert exam fee charged from cash. |
| Executed | Dispatcher → `attemptCertification` → persisted cert on `WorkerState`; scheduler reads it. |
| Effective | Earned sprayer_applicator/wps_handler satisfy the spray gate; machine_operator floor scales specialized work. |
| Observable/recoverable | `get_worker_exposure`/readiness view publishes skill/certs/specialty; `manage_workforce certify` named. |
| Settled/durable | Skill/certs persist on `WorkerState` through Night. |
| Repeatable/economical | Deterministic exam draw; no run executed. |

## Stage-specific trace

`attemptCertification` charges a seeded 6,000c roll on the `labour.cert` stream (`workforce.ts:957`) and a pass raises skill; `CERT_EXAM_IDS` (`:1104`) publishes the exam set. `operatorQualifiedForOperation` requires both spray certs for hired spray work (`scheduler/index.ts:372-377`) and the `machine_operator` skill floor 0.6 for mapped machine operations (`:355-360`). Earned certs also satisfy the `spray_hand` specialty mapping (`:338-341`).

## Stage findings and fixes

No stage-specific finding. OPE-02 resolved (hire description). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: `manage_workforce certify` earns both spray certs after paid exams and the operator binds spray work.
- Negative: a declared cert at hire returns `VALIDATION_ERROR`; missing cert blocks spray at booking.
- Probe status: **not run**.
