# Stage 2 — Specialties

**Stage verdict: Partially functional** — the specialty record, skill floor, rejection and recovery paths are live; the seeded-market skill draw that should set the hired skill is bypassed by the default call path.

## Public surface and availability

| Tool / action | Registration | Phase / availability | Schema |
|---|---|---|---|
| `manage_workforce action=specialty` | `workforce.ts:213-234` (inside the single `manage_workforce` entry) | `M/A/E` | generated; `specialty`, `worker_id` admitted |
| `manage_workforce action=hire` (optional specialty in one action) | `workforce.ts:53-91`, reuses the priced `hire_worker` handler | `M/A/E` | generated; `specialty`, `worker_id` admitted; `role`/`index` **not** admitted on `manage_workforce` |
| `train_worker` | `labor-training.ts:22-163` (nested in `laborToolEntries`) | `M/A/E` | generated; `worker_id`, `certification` admitted |

`WORKER_SPECIALTIES` is a closed map with published floors: `milker`/`stockperson` 0.5, `machine_operator`/`spray_hand`/`flower_cutter` 0.6 (`workforce.ts:39-45`). `isWorkerSpecialtyId` gates unknown ids (`:51`). Provider schema for `manage_workforce` includes `specialty` and `worker_id` (committed artifact `docs/reference/tools/labor-4.json:73-127`; `normalizeToolArgKeys` mirrors `worker_id → workerId`). **source-verified + committed-artifact**.

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | Pass | closed specialty vocabulary; `specialty`/`worker_id` in generated schema; rejection codes `SKILL_TOO_LOW`, `WORKER_NOT_EMPLOYED`, `VALIDATION_ERROR` registered (`tool-codes.ts:391`, `:358`) **source-verified** |
| Reachable | Pass | `setWorkerSpecialty` requires an employed worker and skill floor; rejection `SKILL_TOO_LOW` has no explicit `enablingTool` in the tool data (`workforce.ts:1002-1004`), but the `train_worker` tool is always registered and its description names training **source-verified** |
| Executed | Pass | handler → `setWorkerSpecialty` → `upsertWorkerSeam` on `state.workerSeams` (`workforce.ts:991-1010`) **source-verified** |
| Effective | Pass | specialty changes qualification: `operatorQualifiedForOperation` maps operations to required specialties and refuses mismatches (`scheduler/index.ts:327-355`); `SPECIALTY_TASK_REQUIREMENTS`/`specialtySkillFactor` change chore grading (`task-assignments.ts:447-474`); harvest settlement multiplies realized value by `workerSkillFactor` (`crop-completion-harvest.ts:1367-1379`), which prices skill, performance and fatigue — not the bare specialty label **source-verified** |
| Observable/recoverable | Pass | `readiness.crew[].specialty`, `qualifiedOperations`, `stockChoresQualified`, `specialtyNote` publish the effect (`observe-views.ts:4703-4710`, `:4744-4746`) **source-verified** |
| Settled/durable | Pass | `assertStandingDutiesState` validates `seam.specialty ∈ WORKER_SPECIALTIES` and non-negative authority counters (`invariants-extra.ts:1792-1799`); survives tick/phase via persisted seam **source-verified** |
| Repeatable/economical | **Partial** | reassigning a specialty is idempotent on the seam, but **CD-05**: a default `hire_worker` with no `index` and no `skill` yields skill 1.0 regardless of the seeded pool, so the training cost floor is avoidable **source-verified** |

## Trace

- `manage_workforce action=specialty` reads `workerId`/`worker_id` and `specialty`, calls `setWorkerSpecialty`, and on success echoes `minSkill` from `WORKER_SPECIALTIES` (`workforce.ts:213-234`). `action=hire` calls the hired-worker handler first, then `setWorkerSpecialty` with a caller `workerId` or the returned id (`:53-91`).
- Rejection recovery: `SKILL_TOO_LOW` → `train_worker` posts 12,500c to `professional_fees`/cash and raises skill by 0.1 capped at 2.0 (`labor-training.ts:115-159`; `labour-management.ts#trainWorker:508-535`). One training takes a 0.5 hand to the 0.6 `machine_operator`/`spray_hand` floor.
- `setWorkerSpecialty` is called by no other live engine path; it is a tool-side seam writer, while its *effects* are consumed by the scheduler (qualification) and harvest settlement (workerSkillFactor). Helper has a live caller and live effect. **source-verified**.
- Seeded candidate consistency: with an `index`, `hire_worker` clamps declared skill to `marketCandidate.skill` (`labor.ts:389-424`). Without an index, `marketSkillCeiling` stays `undefined` (`:401-403`) and `skill` defaults to 1 (`:418-424`). See finding **CD-05**.

## Notes / limitations

- `workerSkillFactor` uses `performanceScore` and `worker.skill`, not the specialty id; the specialty's quality effect is therefore indirect (it gates who may bind and supplies the skill floor). This matches the design intent but should not be advertised as a direct specialty-quality multiplier. **source-verified**.
- No runtime probe of skill-floor rejection or recovery was performed.
