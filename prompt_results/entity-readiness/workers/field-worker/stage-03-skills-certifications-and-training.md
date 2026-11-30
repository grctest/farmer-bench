# Stage 3 — Skills, certifications and training

Scope: verify skill scaling, paid training gain, and whether field chores require specialties/certs. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill scaling | `workerSkillFactor` (`workforce.ts`) | source-verified | feeds settlement |
| Training | `trainWorker` (`labour-management.ts`) | source-verified | paid, persisted skill gain |
| Specialties/certs | `WORKER_SPECIALTIES` (`workforce.ts:29-37`), `CERT_EXAM_IDS` | source-verified | mapped to machine/spray/dairy/care, not field chores (FW-03) |
| Skill floor only | `TASK_KIND_SPECS` (`task-assignments.ts:55-135`) uses `FIELD_WORK_MIN_SKILL`, no requiredSpecialty on field kinds | source-verified | under-skill cannot bind |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, `trainWorker`, `hire_worker` |
| Registration / availability | workforce/labor registries |
| Handler | specialty check at `workforce.ts:930-950`; training at `labour-management.ts` |
| Engine mutation | skill/seam persisted |
| Scheduler/Night caller | `operatorQualifiedForOperation`, `workerSkillFactor` |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | skill/ramp published via readiness view |
| Ledger/NAV settlement | training/exam cost charged |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-03 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: 0.49-skill hand rejected from field work.
- Negative: 0.5-skill hand binds field work without any specialty (FW-03).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-03`. No runtime provider or full suite was run.
