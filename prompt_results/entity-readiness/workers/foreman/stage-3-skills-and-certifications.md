# Stage 3 — Skills, certifications and training

Scope: verify skill floors, training, and cert exams are real and cannot bypass the spray/harvest blocklist. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Specialties/skill | `WORKER_SPECIALTIES` (`workforce.ts:29`), `workerSkillFactor` | source-verified | published floors consumed by scheduler |
| Starting skill | `hire_worker` validates 0.3–2 and market ceiling (`tools/registry/labor.ts:399-428`) | source-verified | persisted on `WorkerState` |
| Training | `trainWorker` (`labour-management.ts`) | source-verified | raises skill on employed worker |
| Certification exams | `attemptCertification` (`workforce.ts`), `CERT_EXAM_IDS` | source-verified | earned only; hire-time declaration rejected (`tools/registry/labor.ts:481-497`) |
| Spray/wps gate | `scheduler/index.ts:372-377` | source-verified | both certs required for hired spray operators |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, `hire_worker` |
| Registration / availability | workforce/labor registries |
| Handler | inline handlers → `attemptCertification`, `trainWorker` |
| Engine mutation | skill/cert persisted on employed `WorkerState` |
| Scheduler/Night caller | `operatorQualifiedForOperation` at bind |
| Persisted state / invariants | no phantom cert for owner or unhired id |
| Observation / alert | readiness view publishes role/skill/certs |
| Ledger/NAV settlement | exam fee charged on `labour.cert` stream |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific. Foreman blocklist still prevents cert-based bypass. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `manage_workforce` earns sprayer_applicator on a passing seeded roll.
- Negative: declaring certifications at hire returns `VALIDATION_ERROR` with `enablingTool:'manage_workforce'`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
