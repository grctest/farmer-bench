# 02 — Specialties

**Verdict: Partially functional (source-verified; runtime not re-probed).** Assignment, skill floors and qualified-operation gating are live. Specialty does **not** change scheduler capacity or harvest settlement quality (CW-07).

## Public surface traced

| Item | Value | Symbol |
|---|---|---|
| Tool | `manage_workforce action=specialty` (`M/A/E`) | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` |
| Accepted ids | `milker` (min skill 0.5), `stockperson` (0.5), `machine_operator` (0.6), `spray_hand` (0.6), `flower_cutter` (0.6) | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` |
| Handler | `setWorkerSpecialty(state, workerId, specialty)` | `src/farmbench/engine/workforce.ts#setWorkerSpecialty` |
| Seam write | `upsertWorkerSeam({ workerId, specialty })` on `state.workerSeams` | `src/farmbench/engine/state/foundation-seams.ts` (`WorkerSeamState.specialty`) |
| Invariant | `specialty` must be a published id | `assertStandingDutiesState` (last loop) |
| Consumer 1 — qualification | `SPECIALTY_FOR_OPERATION` maps `spray`, `till`, `plant`, `fertilize`, `harvest`, `haul`, `transport_machine`, `roll`, `mulch`, `stone_pick`, `bale_straw`, `mow_forage`, `rake_forage`, `bale_forage`, `irrigate_run`, `construct` → `machine_operator`; `milking` → `milker` | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Consumer 2 — activation | same predicate, plus explicit `SPECIALTY_REQUIRED` for spray | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` |
| Consumer 3 — chore grading | `SPECIALTY_TASK_REQUIREMENTS` + `specialtySkillFactor` (×1.1 match / ×0.9 mismatch) into `gradeTaskWork` | `src/farmbench/engine/task-assignments.ts#gradeTaskWork`, `#planChore` |
| Consumer 4 — care rosters | `SPECIALTY_FOR_CARE_TASK` gates health-sensitive duties | `src/farmbench/engine/workforce.ts#careTaskBlocker` |
| Consumer 5 — spray rosters | `setSprayStandingDuty` requires `spray_hand` + skill floor | `src/farmbench/engine/workforce.ts#setSprayStandingDuty` |

## Trace

- **Exposed.** `manage_workforce` exposes `specialty`, `worker_id` (provider schema) and `workerId` (dispatch alias) — confirmed by exporting `exportToolSchemas()`; `specialty` is in the closed property set. The handler returns `minSkill` from `WORKER_SPECIALTIES` for the assigned or requested id.
- **Reachable.** Callable in M/A/E on any farm; requires an employed worker id. `setWorkerSpecialty` rejects `UNKNOWN_WORKER`, `WORKER_NOT_EMPLOYED`, an unknown id (`VALIDATION_ERROR`) and a below-floor skill (`SKILL_TOO_LOW`).
- **Recovery.** The `SKILL_TOO_LOW` rejection carries no `enablingTool` in the response payload (`workforce.ts` action `specialty` returns `{ workerId, specialty }` only). Skill can be raised by `train_worker` (+0.1 for 12,500c) or a passed exam (+0.1, 6,000c), which is the documented path, but the recovery hint is implicit (see CW-08 for related friction).
- **Executed.** Synchronous mutation of one seam entry; returns the specialty and floor. No duplicate registration; no shadow tool.
- **Effective — qualified assignment.** Yes. `operatorQualifiedForOperation` refuses the operation when `requiredSpecialty !== undefined && effectiveSpecialty !== requiredSpecialty`, and also enforces `worker.skill >= WORKER_SPECIALTIES[requiredSpecialty].minSkill` even when no specialty is set. The spray shortcut accepts `sprayer_applicator` + `wps_handler` certificates in place of the `spray_hand` specialty (`effectiveSpecialty`), repeated consistently in `activateOperationWorkOrder`.
- **Effective — scheduler capacity.** **No.** `capacityResourcesForState` counts crew as `1 + employed` and derives `effectiveCrewHoursFactor` from onboarding ramp and instruction clarity only. A specialty neither adds nor removes slots.
- **Effective — harvest quality.** **No direct effect.** `crop-completion-harvest.ts` multiplies `workerSkillFactor(state, order.operatorId)`, which uses rolling `performanceScore`, `worker.skill` and fatigue; `specialty` is not read there. Specialty reaches quality only through one-off chore grading (`specialtySkillFactor`) and through qualification (an unspecialised hand cannot run harvest at all).
- **Settled and durable.** The specialty lives on `state.workerSeams` (hashed state); `assertStandingDutiesState` rejects unknown ids on every invariant sweep.
- **Repeatable.** Re-assigning overwrites the specialty; no counter or cost. Rejection is non-destructive (`state` returned unchanged).

## Evidence matrix

| Gate | Result | Symbol | Evidence |
|---|---|---|---|
| Closed specialty vocabulary | ✅ | `WORKER_SPECIALTIES`, `isWorkerSpecialtyId` | source-verified |
| Alias `workerId`/`worker_id` | ✅ | `stringArgAny` in `workforceToolEntries` | source-verified |
| Skill floor on assignment | ✅ | `setWorkerSpecialty` (`SKILL_TOO_LOW`) | source-verified |
| Skill floor on dispatch (even without specialty) | ✅ | `operatorQualifiedForOperation` | source-verified |
| Specialty → qualified assignment | ✅ | `SPECIALTY_FOR_OPERATION` | source-verified |
| Specialty → scheduler capacity | ❌ none | `capacityResourcesForState` | source-verified |
| Specialty → harvest settlement quality | ❌ none | `crop-completion-harvest.ts` `workerSkillFactor` | source-verified |
| Specialty → chore quality | ✅ | `specialtySkillFactor` → `gradeTaskWork` | source-verified |
| Roster specialty gate | ✅ | `careTaskBlocker`, `setSprayStandingDuty` | source-verified |

## Findings

- **CW-07 (Low)** — specialty is live for qualification and chore grading but has no effect on scheduler capacity or harvest settlement quality. This is consistent with `lat.md/machinery-labor.md` (which documents `workerSkillFactor`, not specialty, as the harvest-quality lever) but means a reader who expects "harvest machinery specialty ⇒ better harvest grade" sees a partial mechanic. See [findings-and-fixes.md](findings-and-fixes.md).

