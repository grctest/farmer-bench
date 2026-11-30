# Stage 3 — Skills, certifications and training

Scope: verify training raises skill, cert exams are real, and specialty lives on the seam. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Specialties | `WORKER_SPECIALTIES.milker/stockperson` minSkill 0.5 (`workforce.ts:29-34`) | source-verified | specialties, not roles |
| Specialty gate | `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:104-119`) | source-verified | health-sensitive care gated |
| Skill floors | `SKILL_REQUIRED_FOR_CARE_TASK` (`workforce.ts:91-102`) | source-verified | 0.5 health, 0.3 general |
| Training | `trainWorker` (`labour-management.ts`) | source-verified | paid, persisted gain |
| Certs | `attemptCertification`, `CERT_EXAM_IDS` (`workforce.ts`), vet_assistant | source-verified | earned exams |
| Seam state | `setSpecialty` writes `workerSeams[].specialty` (`workforce.ts:930-950`) | source-verified | LW-02 wording drift |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, `trainWorker` |
| Registration / availability | workforce/labor registries |
| Handler | specialty check + exam roll persisted |
| Engine mutation | skill/seam writes, not `WorkerState.specialty` |
| Scheduler/Night caller | `operatorQualifiedForOperation` for mapped operations |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | skill/specialty published via readiness view |
| Ledger/NAV settlement | exam/training cost charged |
| Evidence class | source-verified (no runtime probe) |

## Findings

LW-02 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: specialty assignment writes the seam and a mapped care operation binds.
- Negative: no `specialty` key written onto raw `WorkerState`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-02`. No runtime provider or full suite was run.
