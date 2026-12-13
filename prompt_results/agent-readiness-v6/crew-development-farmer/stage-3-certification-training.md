# Stage 3 - Certification and training

Goal: compare `train_worker` with `manage_workforce action=certify`; paid skill gain, seeded exam outcomes, named safety certificates, certification gates on dangerous work, ledger/payroll settlement; do not assume both paths grant identical credentials.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Training path | `train_worker` (`src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`, order 95) -> `src/farmbench/engine/labour-management.ts#trainWorker` (`:514-541`): +0.1 skill to `MAX_WORKER_SKILL`, never a credential (`:526-529`) | source-verified |
| Training fee | `TRAINING_COST_CENTS` posted professional_fees/cash (`labor-training.ts:120-136`) | source-verified |
| Exam path | `manage_workforce action=certify` -> `attemptCertification` (`workforce.ts:1000-1145`) | source-verified |
| Closed exam ids | `CERT_EXAM_IDS` (`workforce.ts:1148-1155`): sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant | source-verified |
| Seeded pass | `certExamPassProbability` (`:981-994`) from skill and the specialty floor; `bernoulli` on the `labour.cert` stream (`:1082-1090`) | source-verified |
| Fee and failure | 6,000 cents posted on every attempt (`:1051-1075`); failure returns `CERT_EXAM_FAILED` with a 7-day cooldown stamped on the seam (`:1091-1112`), and the cooldown is enforced before the fee (`:1028-1047`) | source-verified |
| Bounded attempts | `MAX_CERT_ATTEMPTS` 12 (`:61`, `:1021-1024`) | source-verified |
| Credential on pass | skill +0.1, certification appended, training stamp (`:1114-1143`) | source-verified |
| Duplicate guard | `ALREADY_CONTAINED` when the credential exists (`:1015-1017`) | source-verified |
| Train_worker with a certification | `labor-training.ts:64-114` routes to the same `attemptCertification` (same exam, same fee) | source-verified |
| Description parity | the tool says a named certification "requires ... manage_workforce(action=certify)" while the same tool runs the exam (`labor-training.ts:30-31`) - F-CW-08 | source-verified |
| Gates on dangerous work | spray requires both spray credentials (scheduler `:379-385`); bin entry requires harness/oxygen, not a worker certificate (`src/farmbench/engine/bin-entry.ts`); machine ops require none (F-CW-01) | source-verified |
| Hire-to-role | `manage_workforce action=hire` hires first (cash posted) then specializes (`tools/registry/workforce.ts:53-91`); a failed specialty returns the post-hire state with the error code and no rollback or recovery hint - F-CW-03 | source-verified |

## Trace

`hire_worker` -> worker + cash; optional `setWorkerSpecialty` -> seam. `train_worker` -> fee -> skill. `certify` -> fee -> seam attempt counter -> seeded draw -> pass: credential + skill; fail: cooldown. Credentials are read by the scheduler spray branch and by care-task specialty checks (via `vet_assistant` in the health-programme gate, `src/farmbench/engine/herd-health-programme.ts:235-241`). The two paths are not identical: training never grants a credential, the exam always costs more and is the only credential source.

## Verdict

Functional with a hire-rollback edge (source-verified).
