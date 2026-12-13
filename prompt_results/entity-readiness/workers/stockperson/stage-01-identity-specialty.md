# Stage 1 - Identity, specialty definition and how the agent assigns it

Stage verdict: **Partially functional**.

The specialty exists with the right label and floor, no role creates it, and it is persisted and consumed by care-task and chore gates. It is stored on the worker seam, not `WorkerState`, and `SPECIALTY_FOR_OPERATION` has no stockperson entry.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Definition | [[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]] (39-48): `stockperson: { label: 'Stock handling and health', minSkill: 0.5 }`. |
| Not a role | `WorkerRole` (labour-management.ts:124-130) and `hire_worker` `validRoles` (labor.ts:349-357) have no stockperson. |
| Assignment | `manage_workforce action=specialty` -> [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] (959-980), `SKILL_TOO_LOW` below 0.5. |
| Persistence | `state.workerSeams[].specialty` - [[src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState]] (376-451), not `WorkerState`. |
| Invariant | [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] rejects unknown specialty ids (1664-1671). |
| Operational effect | [[src/farmbench/engine/workforce.ts#SPECIALTY_FOR_CARE_TASK]] (123-134) for vaccinate/deworm/foot_trim/vet/inspect/shear; [[src/farmbench/engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS]] (450-465) for night_check/lambing_watch/feeding_assist, hard-enforced in `planChore` (991-1009); named-worker herd diagnostics (herd-health.ts:76-90); `manage_herd_work` via `stockOperatorQualified` (herd-work.ts:105-120; routine-husbandry.ts:144-162). |
| Operation map | [[src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION]] (249-271) - no `stockperson` value (STK-06). |

## Findings

- **STK-02 (Medium)** - the specialty is on the seam, not `WorkerState`, and any role can hold it.
- **STK-06 (Low)** - `SPECIALTY_FOR_OPERATION` does not map any stock operation to `stockperson`.
