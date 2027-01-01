# 02 — Certification

## Persona intent checked here

Earn and apply the four published safety certifications (`sprayer_applicator`, `wps_handler`, `cdl`, `equipment_training`) so dangerous work can be bound, without letting caller labels substitute for earned credentials.

## Tools, schema and registration

| Public tool / action | Schema keys (generated provider schema) | Phase | Handler |
|---|---|---|---|
| `hire_worker` | huge generated surface including `certifications`, `certs`, `worker_id`, `role`, `skill`, `hourly_wage_cents`, `shift_hours`, `workersCompCovered`, … | M/A/E | `laborToolEntries` (`tools/registry/labor.ts:335`) |
| `train_worker` (no cert) | `workerId`/`worker_id`, `certification`, `cert`, … | M/A/E | `laborTrainingToolEntries` (`tools/registry/labor-training.ts:26`) |
| `train_worker certification=<id>` | same — routes to the seeded exam | M/A/E | `laborTrainingToolEntries` |
| `manage_workforce action=certify` | `action`, `workerId`/`worker_id`, `certification`/`cert`, … | M/A/E | `workforceToolEntries` (`tools/registry/workforce.ts:37`) |

`hire_worker` explicitly rejects any non-empty `certifications`/`certs` array with `VALIDATION_ERROR` and `enablingTool: 'manage_workforce'` (`labor.ts:519-533`), so credentials are never declared at hire.

## Engine authority

- **Allowed cert IDs**: `CERT_EXAM_IDS = ['sprayer_applicator','wps_handler','cdl','equipment_training','livestock_safety','vet_assistant']` (`engine/workforce.ts:1332`). Only the first four are in `SAFETY_CERTIFICATIONS` (`engine/safety.ts:65`); the other two are non-safety credentials.
- **Seeded exam**: `attemptCertification` (`engine/workforce.ts:1180`) charges `CERT_EXAM_COST_CENTS = 6_000` to `professional_fees`/`cash`, draws a seeded Bernoulli on the `'labour.cert'` stream with `certExamPassProbability` (`workforce.ts:1160`, base 0.7 scaled by `min(1, skill / specialtyFloor)`), and on success grants the cert and +0.1 skill.
- **Gates**: minimum `WORKER_SPECIALTIES` floor (spray certs use `spray_hand` 0.6, equipment uses `machine_operator` 0.6, livestock uses `stockperson` 0.5); `INSUFFICIENT_FUNDS` when cash < 6,000; `MAX_CERT_ATTEMPTS = 12`; `CERT_RETRY_COOLDOWN_DAYS = 7` with absolute-day rollover; duplicate creds return `ALREADY_CONTAINED`.
- **Failure consequence**: failed exam commits the fee and stamps the retry cooldown (`attemptCertification` returns the charged state with `CERT_EXAM_FAILED`); the dispatcher's isolation rule keeps exam calls alone so batch rollback cannot erase the fee.

## Enforcement at dangerous work

| Surface | Gate | Exact authority |
|---|---|---|
| Spray work-order activation | requires `sprayer_applicator`, then `evaluateWorkSafety({task:'pesticide_handling'})` → `wps_handler` | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (spray block ~413–450), `engine/safety.ts#evaluateWorkSafety` (72) |
| Haul / machine transport | `cdlGateForHaul` → `evaluateWorkSafety({task:'truck_transport', cdlRequired})` beyond the 150-mile exemption | `engine/task-assignments.ts#cdlGateForHaul` (314), `activateOperationWorkOrder` (~610–650) |
| Equipment operations | `equipmentOperationSafetyGate` → `evaluateWorkSafety({task:'equipment_operation'})` → `equipment_training` | `engine/workforce.ts#equipmentOperationSafetyGate` (288); scheduler `operatorQualifiedForOperation` |
| Chore activation (`assign_task` kind=spray) | `TASK_KIND_SPECS.spray.requiredCertifications = ['sprayer_applicator','wps_handler']` and `spray_hand` specialty | `engine/task-assignments.ts` (109–115, 1036–1043), `planChore` |

The same `operatorQualifiedForOperation` is used by dispatch (`engine/scheduler/index.ts:275`) and the work-order activation path, so the two surfaces agree.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| Hire never grants credentials; caller arrays are refused | `tools/registry/labor.ts#laborToolEntries` (519) | source-verified |
| Exams are seeded, cost 6,000c, and can fail with fee + cooldown | `engine/workforce.ts#attemptCertification` (1180) | source-verified |
| Allowed cert IDs and duplicate path | `engine/workforce.ts#CERT_EXAM_IDS` (1332) | source-verified |
| Spray requires both certs at activation | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| CDL gate for haul/transport | `engine/task-assignments.ts#cdlGateForHaul` (314) | source-verified |
| Equipment gate shared by dispatch + activation | `engine/workforce.ts#equipmentOperationSafetyGate` (288) | source-verified |
| Chore `spray` requires both certs | `engine/task-assignments.ts#planChore` (1036) | source-verified |

## Stage assessment

- **Exposed / reachable**: pass for `train_worker`, `manage_workforce`, `hire_worker` (all registered M/A/E, no hidden prerequisite; a worker must exist first, and the rejection names `hire_worker`/`manage_workforce`).
- **Executed / effective**: pass — the exam mutates persisted worker certifications and the gates consume that state on activation.
- **Observable**: partial — duplicate-credential code `ALREADY_CONTAINED` is semantically opaque for a certification retry; minor agent friction (not raised as a separate finding).
- **Settled**: the exam fee is posted once per attempt through the balanced ledger.
- **Runtime**: not probed.

## Post-remediation status (2026-12-31)

The Stage assessment above is the pre-remediation snapshot. No certification-path defect remained open in F-01..F-08; the exam/gate authorities were re-verified and require no change.

