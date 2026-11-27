# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** `workerSkillFactor` and `trainWorker` are live; `attemptCertification` can grant `vet_assistant`/`livestock_safety`, but `trainWorker` itself never grants a credential.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | certify exposed |
| Reachable | PASS | cash+worker |
| Executed | PASS | exam charged |
| Effective | PASS | skill factor |
| Observable and recoverable | PASS | status read |
| Settled and durable | PASS | cost posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `milker`/`stockperson` minSkill 0.5; `SPECIALTY_FOR_CARE_TASK` gates health chores | `src/farmbench/engine/workforce.ts:29-34,105-118` | source-verified |
| `CERT_EXAM_IDS` include `vet_assistant`, `livestock_safety` | `src/farmbench/engine/workforce.ts:1104` | source-verified |
| `trainWorker` +0.1 skill, no certs | `src/farmbench/engine/labour-management.ts:514` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` action `certify`; `train_worker`. _[source-verified]_
- **Handler.** Exam charges 6000¢, scales pass by skill/0.6, +0.1 skill on pass. _[source-verified]_
- **Engine mutation.** `WorkerState.certifications`/`skill`; seam `certAttempts`. _[source-verified]_
- **Observation.** `status` reports skill and `certAttempts`. _[source-verified]_

## Consequence

Cert path is real but distinct from training; no doc error beyond wording.
