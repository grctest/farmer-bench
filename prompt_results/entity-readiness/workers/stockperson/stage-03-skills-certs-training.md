# Stage 3 — Skills, certifications and training

**Verdict: Partially functional (source-only).**

`trainWorker` raises skill and can lift a 0.4 hand to 0.5 to unlock the specialty; `attemptCertification` is a separate paid, seeded exam path that grants `livestock_safety` and `vet_assistant`; specialty assignment is independent of training; pay comes from the hired role's band. The gap is that neither skill nor performance is applied to the *effect* of stock work: health deltas are fixed and `workerSkillFactor` is never called for stock handling (STK-06).

## Evidence matrix

| Capability | Tool / symbol | Behaviour | Evidence |
|---|---|---|---|
| Training raises skill | `train_worker` → `trainWorker` (`labour-management.ts:523`) | `TRAINING_SKILL_GAIN = 0.1`, `TRAINING_COST_CENTS = 12_500`, capped at `MAX_WORKER_SKILL = 2`; a 0.4 hand reaches 0.5 after one session and can then take the stockperson specialty | source-verified |
| Specialty vs training distinct | `manage_workforce action=specialty` → `setWorkerSpecialty` | specialty write touches only `workerSeams[].specialty`; training touches `worker.skill`/`training` | source-verified |
| Certifications | `manage_workforce action=certify` → `attemptCertification` (`workforce.ts:1180`) | `CERT_EXAM_IDS` (`workforce.ts:1332`) includes `livestock_safety` and `vet_assistant`; `certExamPassProbability` uses the stockperson floor for those two; pass grants the cert + 0.1 skill; failure charges 6,000c and stamps a 7-day cooldown | source-verified |
| Vaccinate/preg-check cert gate | `run_herd_diagnostic` → `runHealthDiagnostic` | `VET_ASSISTANT_CERTIFICATION = 'vet_assistant'`; `runHealthDiagnostic` returns `CERT_REQUIRED` for `vaccinate`/`preg_check` when named operator certifications lack it (`herd-health-programme.ts:225-232`) | source-verified |
| Routine procedure cert gate | `applyRoutineProcedure` | `ROUTINE_SAFETY_CERTIFICATION = 'livestock_safety'`; a hand with the cert can dehorn/castrate without the specialty (`routine-procedure-qualified`), otherwise needs `stockperson` | source-verified |
| `workerSkillFactor` | `workforce.ts:1342` | applies `0.9 + performance*0.1 + skillBonus` × fatigue debit; **callers are only** `crop-completion-harvest.ts:1464` (harvest settlement) and `registry-livestock.ts:1753` (milking) — **not** stock handling | source-verified — see STK-06 |
| Skill floor re-check on tools | `stockOperatorQualified` (`routine-husbandry.ts:151`) | checks employed/available and `seam.specialty === 'stockperson'`; does **not** re-read skill, relying on the assignment floor (skill never decreases) | source-verified |
| No separate wage band | `ROLE_WAGE_BAND` | pay comes from `worker.hourlyWageCents` (role band) via `settleWorkerPay`; `livestock` role → `livestock` band | source-verified |

## Complete trace notes

- `attemptCertification` charges the exam fee before the seeded draw, records `certAttempts`, and on failure stamps `nextAttemptDay`/`nextAttemptYearIndex` with absolute-day arithmetic so a year-end retry lands in the next crop year (`workforce.ts:1250-1300`).
- `certExamPassProbability` is `0.7 * min(1, skill / floor)` where floor is `stockperson.minSkill` (0.5) for `livestock_safety`/`vet_assistant`. A 0.5 hand therefore has a 0.7 pass probability.
- `trainWorker` and `attemptCertification` both raise `skill`; the assignment floor is a one-way gate because `MAX_WORKER_SKILL` is 2 and no code lowers skill.
- The health outcome of a care task is fixed at `CARE_TASK_SPECS[task].healthDelta` (vaccinate 1, deworm 1, foot_trim 1, vet 5) regardless of operator skill or performance, and the `runHealthDiagnostic` result is a seeded uniform number independent of operator skill (`herd-health-programme.ts:280-296`). This is the STK-06 gap.

## Gaps recorded

- STK-06 (Medium): `workerSkillFactor` does not apply to stock work and health outcomes are not skill-scaled.