# Spray-hand stage 3 — Skill, certification and training

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| Both cert ids present | `engine/workforce.ts#CERT_EXAM_IDS` :1180–1187 (`sprayer_applicator`, `wps_handler`) | source-verified |
| Cost 6,000¢ per attempt | `CERT_EXAM_COST_CENTS = 6_000` :59; ledger post :1083–1099 | source-verified |
| Base pass 0.7 scaled by skill | `CERT_EXAM_BASE_PASS_PROB = 0.7` :60; `certExamPassProbability` :1013–1026 (`0.7 * min(1, skill/floor)`, floor 0.6 for the two spray certs) | source-verified |
| Max 12 attempts, 7-day cooldown | `MAX_CERT_ATTEMPTS = 12` :61, `CERT_RETRY_COOLDOWN_DAYS = 7` :62; enforcement :1053–1079 | source-verified |
| +0.1 skill on pass | `TRAINING_SKILL_GAIN = 0.1` :56, applied :1150–1156 | source-verified |
| Failures/cooldown/cost persisted and observable | `workerSeams.certAttempts/nextAttemptDay/nextAttemptYearIndex`; `observe.ts#CrewReadinessObservation.certAttempts/nextAttemptDay` | source-verified |
| `SPECIALTY_FOR_OPERATION.spray = spray_hand` | `scheduler/index.ts` :251 | source-verified |
| Both certs block an uncertified spray binding | `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` :197,203; `operatorQualifiedForOperation` :367–372; `TASK_KIND_SPECS.spray.requiredCertifications` (`task-assignments.ts:109–115`) | source-verified |

## Trace

`manage_workforce action=certify` (or `train_worker` with certification) → dispatcher batch isolation (`dispatcher.ts#invokeBatch:1785–1798`) → `workforce.ts#attemptCertification`: validate employed/id/cooldown/cash → `postLedgerEntry(professional_fees debit, cash credit)` → seeded `bernoulli(..., 'labour.cert', ...)` → pass writes cert + skill + training, fail writes attempts + absolute-day cooldown. Note SPRAY-04: the label rate unit is misnamed in `application-constraints.ts#protectionProductLabel` (L/ac copied into an `lb/ac` field); numerically the gate is consistent.
