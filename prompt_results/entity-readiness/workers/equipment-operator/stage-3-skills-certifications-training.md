# Stage 3 — Skills, certifications and training

Scope: verify skill band/default, training gain, earned certs and specialty floor are real and consumed. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill band/default | `hire_worker` 0.3–2 default 1 (`tools/registry/labor.ts:415-428`) | source-verified | on `WorkerState.skill` |
| Skill scales work | `workerSkillFactor` (`workforce.ts`) | source-verified | harvest settlement consumes it |
| Training | `trainWorker` (`labour-management.ts`) | source-verified | bounded positive skill gain |
| Earned certs | `attemptCertification` (`workforce.ts`), `CERT_EXAM_IDS` | source-verified | paid seeded exam grants real certs |
| Specialty floor | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:29`), `SPECIALTY_FOR_OPERATION` | source-verified | enforced at `operatorQualifiedForOperation` |
| Missing cert blocks spray | `scheduler/index.ts:372-377` | source-verified | failure, not warning |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, `hire_worker`, `coach_worker` |
| Registration / availability | workforce/labor registries; cert exam charged from cash |
| Handler | inline handler → `attemptCertification`/`trainWorker` |
| Engine mutation | skill/cert persisted on employed `WorkerState` |
| Scheduler/Night caller | `operatorQualifiedForOperation` at bind |
| Persisted state / invariants | no phantom cert (owner absent from labour workers) |
| Observation / alert | readiness view publishes skill/certs/specialty |
| Ledger/NAV settlement | exam fee on `labour.cert` stream |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific; OPE-02 resolved. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: paid exams earn both spray certs and the operator binds spray work.
- Negative: declared cert at hire returns `VALIDATION_ERROR`; missing cert blocks spray at booking.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
