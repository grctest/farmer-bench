# Stage 3 - Skill, certification and training

Stage verdict: **Fully functional** technically.

Both required certificate ids exist, the exam is costly and seeded with a cap and cooldown, and an uncertified hand cannot bind a spray order.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Cert ids | `sprayer_applicator`, `wps_handler` in [[src/farmbench/engine/workforce.ts#CERT_EXAM_IDS]] (1148-1156); gate constants [[src/farmbench/engine/scheduler/index.ts#SPRAY_REQUIRED_CERTIFICATION]] / [[src/farmbench/engine/scheduler/index.ts#WPS_REQUIRED_CERTIFICATION]] (195-203). |
| Exam | [[src/farmbench/engine/workforce.ts#attemptCertification]] (1000-1146): `CERT_EXAM_COST_CENTS = 6000` per attempt, `CERT_EXAM_BASE_PASS_PROB = 0.7` scaled by skill/floor, `MAX_CERT_ATTEMPTS = 12`, `CERT_RETRY_COOLDOWN_DAYS = 7`, +0.1 skill on pass. |
| Persistence | Certificate on `WorkerState.certifications`; failed attempts/cooldown on the seam (`certAttempts`, `nextAttemptDay`, `nextAttemptYearIndex`). |
| Binding gate | `operatorQualifiedForOperation` for spray requires both certs (scheduler/index.ts:373-382); activation returns `NOT_CERTIFIED` and the WPS gate (registry-work-order-activation.ts:322-390).
| Specialty map | [[src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION]] `spray: 'spray_hand'` (249-271); a fully certified hand satisfies it without the specialty (349-360) - SPRAY-06. |
| Training | `trainWorker` +0.1 capped at 2 (labour-management.ts:514-541). |

## Findings

- **SPRAY-06 (Low)** - the certificate pair can substitute for the specialty.
