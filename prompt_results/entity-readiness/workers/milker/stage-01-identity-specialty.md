# Stage 1 - Identity, specialty definition and how the agent assigns it

Stage verdict: **Partially functional**.

The specialty exists with the right label and floor, cannot be hired as a role, and is persisted
and consumed by the operation map. It persists on the worker seam, not on `WorkerState`.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Definition | [[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]] (39-48): `milker: { label: 'Milking and parlor care', minSkill: 0.5 }`. |
| Not a role | `WorkerRole` has no `milker` (labour-management.ts:124-130) and `hire_worker`'s `validRoles` excludes it (labor.ts:349-357). |
| Assignment | `manage_workforce action=specialty` -> [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] (959-980): employed, known specialty, `skill >= 0.5` else `SKILL_TOO_LOW`. |
| Persistence | `state.workerSeams[].specialty` - [[src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState]] (376-451), not a `WorkerState` field. Upserted by [[src/farmbench/engine/task-assignments.ts#upsertWorkerSeam]] (679-693). |
| Invariant | [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] (1664-1671) rejects an unknown specialty id. |
| Operational effect | [[src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION]] (249-271) maps `milking: 'milker'`; `operatorQualifiedForOperation` requires it (339-372); the parlor collect gate filters on it (registry-livestock.ts:1347-1362); observation publishes `parlorQualified` (observe-views.ts:4096-4099). |

## Findings

- **MILK-01 (Medium)** - the specialty is stored on the seam, not `WorkerState`, and no role check
  binds it: any hired role can hold `milker` if its skill is >= 0.5.
