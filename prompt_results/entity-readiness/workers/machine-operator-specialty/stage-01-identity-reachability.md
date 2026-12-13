# Stage 1 - Identity, role and reachability

Stage verdict: **Fully functional** technically.

`machine_operator` is a distinct specialty with a 0.6 floor, assignable through `manage_workforce`, stored against a real `WorkerState`, and gated by `workerAvailable`. No alias collapses it into a field worker, spray hand or contractor.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Definition | [[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]] (39-48): `machine_operator: { label: 'Field and harvest machinery', minSkill: 0.6 }`. |
| Not a role | `WorkerRole` (labour-management.ts:124-130) has no machine_operator; `hire_worker` `validRoles` (labor.ts:349-357) neither. |
| Assignment | `manage_workforce action=specialty` -> [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] (959-980), `SKILL_TOO_LOW` below 0.6; `hire` can assign it in one action (registry/workforce.ts:80-120). |
| Worker identity | `WorkerState.id` from the high-water sequence (labor.ts:632-651; core/ids.ts). |
| Availability | [[src/farmbench/engine/labor.ts#workerAvailable]] (470-484). |
| No alias | `isWorkerSpecialtyId` exact check (workforce.ts:50-55). Contractor work uses `operatorId: 'CONTRACTOR'` and a separate settlement path (coop-system.ts:700-710), never this specialty. |
| Reachable | `manage_workforce` is always exposed; no hidden prerequisite beyond an employed worker at skill 0.6. |

## Findings

- **MO-03 (Low)** - the specialty lives on `workerSeams[].specialty` and any role may hold it.
