# Stage 3 — Skills, certifications and training

Training and exams are real, paid and state-changing, but `workerSkillFactor` is not applied to milking and the exam vocabulary contains no milk-safety/health credential. There is correctly no separate milker wage band.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `train_worker`, `manage_workforce action=certify`, `hire_worker` all single-registered with full schemas | source-verified |
| Reachable | Pass | Cash/employment/skill cap gates return specific codes | source-verified |
| Executed | Pass | `trainWorker` and `attemptCertification` mutate `WorkerState` and post fees | source-verified |
| Effective | Partial | `workerSkillFactor` feeds crop harvest and `assign_task`, not milk collect/settlement | source-verified |
| Observable and recoverable | Pass | Skill/certs published in `CrewReadinessObservation` and exam `passProbability`/`nextAttemptDay` returned | source-verified |
| Settled and durable | Pass | Exam fee posted to `professional_fees`/cash; skill/certs persist | source-verified |
| Repeatable and economical | Partial | Training cost real; no milker-specific productivity return | source-verified |

**Stage verdict: Partially functional.** No separate milker wage band is present (verified); pay flows from the hired role's `hourlyWageCents` through `settleWorkerPay`.

## Full trace

1. **Public tool/action + exact schema.** `train_worker` (`tools/registry/labor-training.ts:25-31`), `manage_workforce action=certify` (`tools/registry/workforce.ts:149-170`), `hire_worker` (`tools/registry/labor.ts:100-119`, roles operator/field/livestock/logistics/foreman — no `milker` role).
2. **Registration/availability predicate.** All domain `labor`, phase M/A/E, no state predicate; schemas from `input-schema-fallbacks.json` (`train_worker`, `manage_workforce`, `hire_worker`) merged with `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571`). `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` handle `cert`/`certification`, `worker_id`/`workerId`, `wage_cents_per_hour`/`hourlyWageCents`.
3. **Handler.** `train_worker` (`labor-training.ts:32-157`) calls `trainWorker` (`labour-management.ts:469`) or `attemptCertification` (`workforce.ts:529-639`); `manage_workforce certify` calls the same exam with seed (`workforce.ts:47-48,152-158`).
4. **Engine mutation.** Exam raises `skill` by `TRAINING_SKILL_GAIN` 0.1 and appends a cert (`workforce.ts:610-626`); attempt counter `certAttempts` on seam (`:578-583`). `CERT_EXAM_IDS = [sprayer_applicator, wps_handler, cdl, equipment_training]` (`workforce.ts:642-647`) — no health/milk cert; parlour requires none, so no gate is unfulfilled, but the advertised health-cert path does not exist.
5. **Scheduler/Night caller.** `workerSkillFactor` (`workforce.ts:650-661`) is called only by crop harvest settlement (`crop-completion.ts:1147`) and `assign_task` (`tools/registry/labor.ts:851`). Milk collect (`registry-livestock.ts:831-893`) uses `deriveMilkComponents` from herd state, never worker skill.
6. **Persisted state + invariants.** Skill/certs/training on `WorkerState` (`labor.ts:19-56`); `certAttempts` on seam; exam cost ledger-neutral at post time.
7. **Observation/alert.** `CrewReadinessObservation.certifications` (`observe-views.ts:1928`); exam result includes `passProbability`, `attempts`, `nextAttemptDay` (`workforce.ts:600-605`).
8. **Ledger/NAV settlement.** `TRAINING_COST_CENTS` and `CERT_EXAM_COST_CENTS` (6,000) posted to `professional_fees`/cash (`labor-training.ts:117-133`, `workforce.ts:553-577`). Payroll uses role band `hourlyWageCents` via `updateWorkerDay` → `settleWorkerPay` (`labor.ts:125-167`, `labor-system.ts:865-869`) — no milker band.
9. **Exact source symbols.** `engine/workforce.ts:43-50,529-639,642-661`; `engine/labour-management.ts:469,731,747`; `engine/labour-ramp.ts:5`; `tools/registry/labor-training.ts:22-160`; `tools/registry/labor.ts:100-119`; `engine/labor.ts:82-102,125-167`; `engine/crop-completion.ts:1147`; `engine/crew-morale.ts:5,12`.
10. **Evidence class.** Source-verified; runtime not re-probed. Findings MK-05, MK-06.
