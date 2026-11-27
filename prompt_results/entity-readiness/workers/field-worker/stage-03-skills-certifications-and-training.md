# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** `workerSkillFactor` scales field-sensitive settlement and `trainWorker` raises skill by +0.1 with a real cost; certifications exist but field chores require none, so the skill floor is the only gate.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `train_worker` and `manage_workforce` certify exposed once (source-verified) |
| Reachable | PASS | Cash and employed worker required (source-verified) |
| Executed | PASS | `trainWorker` raises skill; `attemptCertification` charges 6000 (source-verified) |
| Effective | PASS | `workerSkillFactor` applies skill/performance/fatigue (source-verified) |
| Observable | PASS | `get_worker_performance` and status expose skill (source-verified) |
| Settled | PARTIAL | Training cost posted; certification grants skill on pass (source-verified) |
| Repeatable | PASS | Skill persisted on `WorkerState` (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerSkillFactor` uses seam performance, skill bonus, fatigue debit | `src/farmbench/engine/workforce.ts:1114-1132` | source-verified |
| `trainWorker` +0.1 skill, no certs | `src/farmbench/engine/labour-management.ts:514-540` | source-verified |
| `CERT_EXAM_COST_CENTS=6000`, base pass 0.7, cap 12, cooldown 7d | `src/farmbench/engine/workforce.ts:48-51` | source-verified |
| `CERT_EXAM_IDS` include sprayer_applicator/wps_handler/cdl etc. | `src/farmbench/engine/workforce.ts:1104-1111` | source-verified |
| Field chores need no certification (only spray does) | `src/farmbench/engine/task-assignments.ts:55-135` | source-verified |

## Full trace

- **Public tool + schema.** `train_worker` in `laborTrainingToolEntries`; `manage_workforce` action `certify`. _[source-verified]_
- **Handler.** `trainWorker` charges session cost and persists `training.daysCompleted`; `attemptCertification` posts exam fee and grants skill+cert on seeded pass. _[source-verified]_
- **Engine mutation.** `WorkerState.skill` and `.certifications`, `.training` updated; seam `certAttempts`/`nextAttemptDay` persisted. _[source-verified]_
- **Scheduler / Night.** `operatorQualifiedForOperation` reads `worker.skill` against `FIELD_WORK_MIN_SKILL` and specialty floors. _[source-verified]_
- **Observation.** `manage_workforce` action `status` reports skill and `certAttempts`. _[source-verified]_
- **Ledger / NAV.** Exam fee and training fee posted via `postLedgerEntry`. _[source-verified]_
- **Exact symbols.** `trainWorker`, `workerSkillFactor`, `attemptCertification`, `CERT_EXAM_IDS`, `WORKER_SPECIALTIES`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Field skill and training are live; the prompt's implication that `WORKER_SPECIALTIES`/`CERT_EXAM_IDS` gate field work is only true for specialties' skill floor, not for any field-specific certification. See FW-03.
