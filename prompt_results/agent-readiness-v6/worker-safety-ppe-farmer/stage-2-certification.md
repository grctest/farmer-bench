# Stage 2 — Certification (worker-safety and PPE farmer)

**Stage verdict: Fully functional (technical).** Hiring/training/workforce certification actions use closed exam allowlists, seeded exams, cost/cap gates, and are enforced at spray/haul/equipment/task activation. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `hire_worker certifications=...` | worker role, certifications array | `laborToolEntries` `src/farmbench/tools/registry/labor.ts:311` | persists worker certs; `evaluateWorkSafety` (`src/farmbench/engine/safety.ts:70`) gates tasks | Night rolls read certs | `OPERATOR_NOT_QUALIFIED` codes | source-verified |
| `train_worker certification=...` | cert id, worker id | `laborTrainingToolEntries` `src/farmbench/tools/registry/labor-training.ts:26` | `attemptCertification` (`src/farmbench/engine/workforce.ts:957`) validates `CERT_EXAM_IDS`, dedupes, caps attempts, charges exam | seeded exam result persisted | `CERT_RETRY_COOLDOWN`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | source-verified |
| `manage_workforce action=certify` | cert id, worker id | `workforceToolEntries` `src/farmbench/tools/registry/workforce.ts` | same engine authority as above | — | roster/gaps reads | source-verified |
| `schedule_safety_inspection`, `complete_safety_inspection` | inspection id | `laborToolEntries` :2083, :2161 | engine helpers `safety.ts:233,268` | deadline and completion notices | WSP-2 closed | source-verified |

## Complete trace

`attemptCertification` checks the worker exists, the certification is in `CERT_EXAM_IDS`, that it is not already held, that the attempt cap is not exceeded, that the retry cooldown has elapsed and that cash covers the exam fee, then rolls a seeded exam outcome and posts a balanced ledger entry. `isSafetyCertified` (used by `rollInjury`) and `evaluateWorkSafety` are the enforcement readers, so a credential cannot be forged by a caller label. Task activation re-derives operator state through `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` and `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`.

## Findings raised in this stage

- None. WSP-2 (missing inspection tools) is closed in current source.
