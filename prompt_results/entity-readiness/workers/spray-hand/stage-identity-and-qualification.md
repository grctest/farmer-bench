# Stages 1 and 3 — Identity, role, reachability; skill, certification and training

## Verdict
- Stage 1 (identity/reachability): **Fully functional** at the source level.
- Stage 3 (skill/certification/training): **Partially functional** (gates exist; one probability
  expression uses the wrong specialty constant).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `manage_workforce` action to set specialty | `setWorkerSpecialty` checks `isWorkerSpecialtyId` and skill floor | `setWorkerSpecialty` | `upsertWorkerSeam({specialty})` | consumed by `operatorQualifiedForOperation` | `workerSeams[].specialty` | `SKILL_TOO_LOW` / `VALIDATION_ERROR` codes | none | `workforce.ts:944` | source-verified |
| 1 | roster via `manage_workforce` | `setSprayStandingDuty` | `setSprayStandingDuty` | writes `extendedSystems.sprayStandingDuties` | `advanceSprayStandingDuties` | `SprayStandingDutiesState` | `SPECIALTY_REQUIRED`, `OPERATOR_EXHAUSTED` | none | `workforce.ts:381` | source-verified |
| 1 | catalog | `WORKER_SPECIALTIES.spray_hand = { label:'Crop-protection application', minSkill:0.6 }` | — | — | — | static | provider-visible through workforce tooling | — | `workforce.ts:33` | source-verified |
| 3 | `attempt_certification` | `CERT_EXAM_IDS` includes `sprayer_applicator`, `wps_handler` | `attemptCertification` | skill +0.1, appends certification, training stamp | none | `worker.certifications`, `training`, `workerSeams.certAttempts/nextAttemptDay` | `CERT_EXAM_FAILED`, `CERT_RETRY_COOLDOWN`, `RECORD_CAP_EXCEEDED`, `ALREADY_CONTAINED` | posts `professional_fees` debit / cash credit `CERT_EXAM_COST_CENTS=6000` | `workforce.ts:970`, `workforce.ts:1117` | source-verified |
| 3 | work-order binding | `SPECIALTY_FOR_OPERATION.spray = 'spray_hand'` | `operatorQualifiedForOperation` | rejects unqualified operator | re-checked per tick (`scheduler/index.ts:862,1190,...`) | work order operator binding | no specific rejection surfaced here | none | `scheduler/index.ts:241`, `scheduler/index.ts:278` | source-verified |
| 3 | work-order binding | `SPRAY_REQUIRED_CERTIFICATION='sprayer_applicator'`, `WPS_REQUIRED_CERTIFICATION='wps_handler'` | `operatorQualifiedForOperation` requires both | rejects binding | per-tick | certifications on worker | false | none | `scheduler/index.ts:186`, `scheduler/index.ts:192`, `scheduler/index.ts:370` | source-verified |

## Trace
`WORKER_SPECIALTIES.spray_hand` is a distinct closed-vocabulary specialty with the exact label and
0.6 minimum skill (`workforce.ts:29-35`). Specialty assignment is validated and stored on the worker
seam; the spray roster checks both the 0.6 floor and the `spray_hand` specialty
(`workforce.ts:404-420`). A spray work order binds only when the operator holds *both*
`sprayer_applicator` and `wps_handler` (`scheduler/index.ts:370-374`); the same predicate is
re-checked at execution. The exam charges 6000¢, caps attempts at 12, enforces a 7-day cooldown via
absolute-day ordinals, and grants +0.1 skill on a pass (`workforce.ts:970-1114`).

## Defect
`attemptCertification` computes `passProbability = CERT_EXAM_BASE_PASS_PROB *
Math.min(1, worker.skill / WORKER_SPECIALTIES.machine_operator.minSkill)` (`workforce.ts:1051`).
The denominator is the machine-operator floor, not the spray-hand floor or the examined
certification's specialty. It is numerically identical today (both 0.6) but is the wrong authority.
See SH-01.

## Sub-note
The prompt cites `setStandingDuty` as placing the spray hand on the right days. `setStandingDuty`
accepts only `CareTask` values (`workforce.ts:302`); the spray roster is the separate
`setSprayStandingDuty` (`workforce.ts:381`). See SH-04.
