# Stage 01 — Identity, specialty definition and how the agent assigns it

Prompt section 3.1.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| `milker` exists with label "Milking and parlor care" and `minSkill 0.5` | yes | `engine/workforce.ts#WORKER_SPECIALTIES` | source-verified |
| Specialty, not role string | `WorkerRole` = operator/field/livestock/logistics/foreman; no `milker` role; `ROLE_WAGE_BAND` has no milker; `hire_worker` rejects unknown role | `engine/labour-management.ts#WorkerRole`, `#ROLE_WAGE_BAND`; `tools/registry/labor.ts#laborToolEntries` | source-verified |
| Assignment tool | `manage_workforce action=specialty` (also `action=hire&specialty`) → `setWorkerSpecialty` | `tools/registry/workforce.ts#workforceToolEntries`; `engine/workforce.ts#setWorkerSpecialty` | source-verified |
| Skill floor enforced | `worker.skill < WORKER_SPECIALTIES[specialty].minSkill` → `SKILL_TOO_LOW`; unknown worker → `UNKNOWN_WORKER`; not employed → `WORKER_NOT_EMPLOYED`; unknown specialty → `VALIDATION_ERROR` | `engine/workforce.ts#setWorkerSpecialty` | source-verified |
| Persistence | seam entry `workerSeams[workerId].specialty` (merge upsert, never overwritten by other writers) | `engine/task-assignments.ts#upsertWorkerSeam`; `engine/state/foundation-seams.ts#WorkerSeamState` | source-verified |
| Persistence check (invariant) | `isWorkerSpecialtyId(seam.specialty)` else throw | `engine/state/invariants-extra.ts` | source-verified |
| Operational effect | `SPECIALTY_FOR_OPERATION.milking = 'milker'`; `operatorQualifiedForOperation` returns false for any other/no specialty | `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation` | source-verified |
| Parlour consumer | `collect` builds `specialtyIds` from `seam.specialty === 'milker' && skill >= 0.5` and rejects a named non-milker with `SPECIALTY_REQUIRED` | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Seam, not `WorkerState` | `WorkerState` has no `specialty` field | `engine/labor.ts#WorkerState` | source-verified |
| Observation read-back | `readiness.crew[].specialty`, `parlorQualified`; `manage_workforce action=status` | `engine/observe-views.ts`; `tools/registry/workforce.ts` | source-verified |

## Trace

`manage_workforce(action=specialty, workerId, specialty)`
→ `stringArgAny` → `setWorkerSpecialty`
→ `workerById` / `isWorkerSpecialtyId` / `apply skill floor`
→ `upsertWorkerSeam` → `state.workerSeams`
→ `assertStateInvariants` (specialty in vocabulary)
→ `operatorQualifiedForOperation(..., 'milking')`
→ `manage_livestock action=collect` binds the hand.

## Findings

- **MILK-02 (Medium):** the specialty lives on `workerSeams`, not `WorkerState`,
  so any worker view without the seam reports an unqualified hand; this is the
  prior open caveat MILK-01.

## Stage verdict

**Functional** (source-verified). Identity, floor, assignment, persistence and
the operation map are real; the seam-only storage is a structural friction
finding.
