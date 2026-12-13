# Stage 1 - Identity, role and reachability

Stage verdict: **Fully functional** technically.

`spray_hand` is a distinct specialty with a 0.6 floor, assignable through `manage_workforce`, stored against a real `WorkerState`, and gated by `workerAvailable`. No alias collapses it into a generic hand.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Definition | [[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]] (39-48): `spray_hand: { label: 'Crop-protection application', minSkill: 0.6 }`. |
| Not a role | `WorkerRole` (labour-management.ts:124-130) and `hire_worker` `validRoles` (labor.ts:349-357) have no spray_hand. |
| Assignment | `manage_workforce action=specialty` -> [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] (959-980), `SKILL_TOO_LOW` below 0.6; also `manage_workforce action=hire` can assign it in one step (registry/workforce.ts:80-120). |
| Worker identity | `WorkerState.id` allocated above the high-water sequence (labor.ts:632-651; core/ids.ts `nextSequenceNumber`). |
| Availability | [[src/farmbench/engine/labor.ts#workerAvailable]] (470-484) - employed, no injury/illness, no time off, fatigue < 90, hours <= 1.5x shift. |
| No alias | `isWorkerSpecialtyId` is an exact `Object.hasOwn` check (workforce.ts:50-55); the operation-level shortcut for a fully certified hand is a certification path, not an alias (scheduler/index.ts:349-360). |
| Reachable | `manage_workforce` has no availability predicate (always exposed); assignment needs only an employed worker at skill >= 0.6. |

## Findings

None.
