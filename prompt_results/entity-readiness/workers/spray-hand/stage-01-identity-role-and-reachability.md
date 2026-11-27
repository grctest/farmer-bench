# Stage 1 — Identity, role and reachability

**Stage verdict: Partially functional.** `spray_hand` is a distinct specialty at minSkill 0.6, assignable through `manage_workforce`; a hired worker with both certs can satisfy the spray mapping without an assigned seam specialty.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce exposed |
| Reachable | PASS | skill/cert gate |
| Executed | PASS | handler |
| Effective | PARTIAL | cert substitute |
| Observable and recoverable | PASS | status read |
| Settled and durable | PASS | persist |
| Repeatable and economical | PARTIAL | catalog context |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.spray_hand` minSkill 0.6, 'Crop-protection application' | `engine/workforce.ts:33` | source-verified |
| `manage_workforce` can hire/assign specialty | `tools/registry/workforce.ts:33` | source-verified |
| Both certs in `CERT_EXAM_IDS`; cost 6000, base 0.7, cap 12, cooldown 7d, +0.1 skill | `engine/workforce.ts:48-51,957,1104` | source-verified |
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` and spray branch | `engine/scheduler/index.ts:178,184,338,372` | source-verified |
| Earned certs can substitute for the seam specialty | `engine/scheduler/index.ts:332-340` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` hire/specialty/certify actions. _[source-verified]_
- **Handler.** `setWorkerSpecialty` and `attemptCertification`. _[source-verified]_
- **Observation.** status reports specialty/certAttempts. _[source-verified]_

## Consequence

Reachable in opening state; no caller-forged credential (certs only via paid exam). See SH-02.
