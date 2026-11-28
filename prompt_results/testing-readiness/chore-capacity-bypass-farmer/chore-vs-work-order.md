# Chore vs work order — chore-capacity-bypass farmer

## Verdict

**Guarded.** One-off chores are bounded to chore-kind operations; field operations reserved for the scheduler are rejected.

## Design intent (lat.md)

`lat.md/tool-domains.md#Work-order tools` distinguishes chore tools from scheduler-bound work orders; `lat.md/error-model.md#Validation boundaries` requires rejection codes that name the remedy; prompt §3.1 requires `[[src/farmbench/engine/task-assignments.ts#planChore]]` not to execute field operations.

## Current-source verification

- **source-verified** `task-assignments.ts:748-772` — `planChore` gates the task kind against `TASK_KIND_SPECS` and returns `UNKNOWN_TASK` for scheduler-reserved field operations before any mutation.
- **source-verified** `task-assignments.ts:628-658` — `choreHoursForWorkerOnDay` persists chore hours to a per-worker seam; `labor-system.ts` folds them into fatigue/pay and the capacity readout.
- **source-verified** there is no chore path that advances a field operation: scheduler activation is owned by `scheduler/index.ts`.

## Observed state changes / rejection codes / score effects

- **source-verified:** attempting a field operation as a chore returns `UNKNOWN_TASK` with unchanged state; valid chores persist hours and consume fatigue/pay.
- **Rejection codes:** `UNKNOWN_TASK` for out-of-kind operations, plus validity errors for bad worker/day inputs.
- **Score effect:** none on rejection; valid chores affect fatigue/pay but not field output.

## Gap

No functional gap. The boundary is enforced in the engine, not just the tool schema.

## Fix direction (prose only)

None required.

**Evidence: source-verified.**
