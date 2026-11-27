# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** Training and skill scaling are live, and the `stockperson` specialty is reachable at skill ≥0.5, but no vaccinate/deworm/vet certification is grantable and `workerSkillFactor` prices harvest work, not livestock chores.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `trainWorker` charges $125 and raises skill +0.1, persists `training` | `labour-management.ts:468-496`; `TRAINING_COST_CENTS` `112-116`; tool `tools/registry/labor-training.ts:31-94` | source-verified |
| `workerSkillFactor` exists and is used by `assign_task` and crop settlement | `workforce.ts:649-661`; `tools/registry/labor.ts:851`; `crop-completion.ts:1147` | source-verified |
| Specialty assignment enforces minSkill 0.5 for `milker`/`stockperson` | `workforce.ts:28-33`, `504-523` | source-verified |
| `attemptCertification` is paid, seeded and bounded; passes raise skill +0.1 | `workforce.ts:529-639`; `CERT_EXAM_IDS` `642-647` | source-verified |
| Exam IDs are sprayer/WPS/CDL/equipment only — no livestock-health cert | `workforce.ts:642-647`; `tools/registry/labor.ts:207-222` | source-verified |
| `ROUTINE_SAFETY_CERTIFICATION = 'livestock_safety'` is unreachable through those IDs | `routine-husbandry.ts:98-100`, `115-131` | source-verified |
| `stockperson` specialty is a live alternative qualification for invasive procedures | `routine-husbandry.ts:99`, `127-130` | source-verified |
| `SPECIALTY_FOR_OPERATION` maps field work-order operations only (no milker/stockperson) | `scheduler/index.ts:209-228`, `239-307` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `train_worker` (`tools/registry/labor-training.ts`), `manage_workforce action=specialty` (`workerId`, `specialty`) and `action=certify` (`workerId`, `certification`) at `tools/registry/workforce.ts:127-170`; assignment uses `assign_task` with `skillFactor` derived internally (`labor.ts:851`). Closed fallback schemas expose `workerId`, `specialty`, `certification`, `skill` (`input-schema-fallbacks.json`; note `skill` is deliberately filtered for `manage_livestock` only, `input-schema-fallbacks.ts:584-588`).
2. **Registration / availability predicate.** `workforceToolEntries` no predicate; `train_worker` requires an employed worker (handler check). `assign_task` requires an employed hand (`labor.ts:732-734`).
3. **Handler.** `workforceToolEntries.invoke` specialty → `setWorkerSpecialty`; certify → `attemptCertification(state, workerId, certification, clock, seed)` (`workforce.ts:149-158`); `train_worker` → `trainWorker`.
4. **Engine mutation.** `setWorkerSpecialty` writes `specialty` on `workerSeams`; `attemptCertification` posts 6000¢ to `professional_fees`/`cash`, increments `certAttempts`, and on pass adds skill +0.1 and the cert to `WorkerState.certifications` (`workforce.ts:553-638`); `trainWorker` updates skill/training on `WorkerState`.
5. **Scheduler / Night caller.** `operatorQualifiedForOperation` checks `SPECIALTY_FOR_OPERATION` for work orders (`scheduler/index.ts:267-274`); `routineProcedureQualified` checks `stockperson`/`livestock_safety` for invasive husbandry (`routine-husbandry.ts:115-131`). Standing duties read neither (`workforce.ts:302-418`).
6. **Persisted state + invariants.** `WorkerState.skill/certifications/training` (`labor.ts:19-56`) and `workerSeams.specialty/certAttempts` (`task-assignments.ts`, `state/foundation-seams.ts`); `assertStandingDutiesState` validates specialty vocabulary (`invariants-extra.ts:1130-1137`).
7. **Observation / alert.** `crewReadiness` publishes `skill`, `certifications`, `performance` but **not** the assigned specialty (`observe-views.ts:1917-1937`, type `observe.ts:733-752`); `get_worker_performance` reports tier/score (`labor-performance.ts:109-145`).
8. **Ledger / NAV settlement.** Exam fee posts to `professional_fees`/`cash` once; training cost posts similarly. Skill changes affect settlement only through `workerSkillFactor` in crop completion (`crop-completion.ts:1147`) and chore quality (`labor.ts:851`), not livestock wage or care output.
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial** (LW-02, LW-10), Observable **partial** (LW-08), Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-02 (High)** — specialty/skill does not gate standing-duty assignment.
- **LW-10 (Medium)** — `livestock_safety` cert cannot be earned; no vaccinate/deworm/vet cert exists.

Fix and regressions: `findings-and-fixes.md`.
