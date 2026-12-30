# Stage 3 — Skill, certification and training

## Scope

Spraying requires both `sprayer_applicator` and `wps_handler`. Verify both exam IDs, the 6,000¢ fee, 0.7 base pass probability scaled by skill, `MAX_CERT_ATTEMPTS = 12`, the 7-day cooldown, +0.1 skill on pass, persistence/observability, `SPECIALTY_FOR_OPERATION.spray = spray_hand`, and the two certification gates.

## Stage verdict

**Partially functional** — the certification loop is implemented and persisted end to end; the RUP label gate accepts either certificate (SPRAY-05).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool / schema | `manage_workforce action=certify` (workerId, certification/cert). | `tools/registry/workforce.ts#workforceToolEntries` `certify` | source-verified |
| Exam IDs | `CERT_EXAM_IDS = ['sprayer_applicator','wps_handler','cdl','equipment_training','livestock_safety','vet_assistant']`. | `engine/workforce.ts#CERT_EXAM_IDS` | source-verified |
| Cost / pass / cap / cooldown | `CERT_EXAM_COST_CENTS = 6_000`, `CERT_EXAM_BASE_PASS_PROB = 0.7`, `MAX_CERT_ATTEMPTS = 12`, `CERT_RETRY_COOLDOWN_DAYS = 7`. `certExamPassProbability` scales by `skill / minSkill` for the relevant specialty floor (0.6 for spray). | `engine/workforce.ts#attemptCertification`, `certExamPassProbability` | source-verified |
| Handler / mutation | `attemptCertification`: rejects unknown worker/unemployed/unknown cert/already-held/attempts≥12/cooldown/cash; posts a balanced `professional_fees`/`cash` ledger entry; increments `certAttempts`; rolls seeded Bernoulli on `labour.cert`; on failure stamps `nextAttemptDay`/`nextAttemptYearIndex`; on pass adds cert and +0.1 skill (cap 2). | `engine/workforce.ts#attemptCertification` | source-verified |
| Persistence | `WorkerSeamState.certAttempts`, `nextAttemptDay`, `nextAttemptYearIndex`; `WorkerState.certifications`, `skill`, `training`. | `engine/state/foundation-seams.ts`; `engine/labor.ts#WorkerState` | source-verified |
| Observation | `manage_workforce action=status` reports `certAttempts`; `CERT_EXAM_FAILED` data includes `costCents`, `passProbability`, `attempts`, `nextAttemptDay`. | `tools/registry/workforce.ts` `status`/`certify` | source-verified |
| Scheduler mapping | `SPECIALTY_FOR_OPERATION.spray = 'spray_hand'`; `operatorQualifiedForOperation` requires both `SPRAY_REQUIRED_CERTIFICATION='sprayer_applicator'` and `WPS_REQUIRED_CERTIFICATION='wps_handler'`; earned spray creds satisfy the `spray_hand` mapping. | `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `operatorQualifiedForOperation` | source-verified |
| Label RUP gate | `applicatorCertifiedFor` returns true when either certificate is present; `checkApplicationLabel` calls `rupPermitted(label.restrictedUse, applicatorCertified)`. | `tools/work-order-label-checks.ts#applicatorCertifiedFor`; `engine/application-constraints.ts#rupPermitted` | source-verified |

## Trace summary

The certification loop is complete: cost, seeded pass, cooldown, attempt cap and skill increase are all persisted and the scheduler hard-blocks a spray order for a hand missing either certificate until activation, where `operatorQualifiedForOperation` re-checks. The only gap is that the restricted-use label gate accepts a worker holding only one of the two certificates (SPRAY-05), which can let an order book while activation then refuses it.

## Findings referenced

- SPRAY-05.
