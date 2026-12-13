# Stage 2 - Best and worst assignment and working conditions

Stage verdict: **Partially functional**.

A rested specialised hand is required for night stock chores and health-sensitive care, and a missing specialty is refused specifically. Fatigue is tracked on the worker.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Skill floor at assignment | workforce.ts:959-980 (`SKILL_TOO_LOW`). |
| Missing specialty blocks | `planChore` returns `OPERATOR_NOT_QUALIFIED` with `manage_workforce` for stockperson chores (task-assignments.ts:991-1009); `careTaskBlocker` returns `SPECIALTY_REQUIRED` (workforce.ts:260-270); `husbandry_task` returns `PRECONDITION_FAILED` naming the specialty (animal-care.ts:450-465). |
| Night chores | `night_check` (min 0.3, critical, 1.25x) and `lambing_watch` (min 0.6, critical, 1.25x) both require stockperson (task-assignments.ts:63-78, 455-460). |
| Fatigue | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190). |
| Worst case | No quarantine/movement check performed: `quarantine_herd` and movement certificates are instant tools that no worker is bound to (STK-04). |

## Findings

- **STK-04 (Medium)** - several advertised stockperson duties bind no operator.
- **STK-08 (Low)** - Night duty hours are booked outside the single daily band (same defect as the livestock-worker audit LW-03).
