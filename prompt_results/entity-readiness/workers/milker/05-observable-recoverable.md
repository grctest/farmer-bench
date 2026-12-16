# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Task binding enforces specialty | `TASK_KIND_SPECS` + `SPECIALTY_TASK_REQUIREMENTS` (`src/farmbench/engine/task-assignments.ts:447-470`, `:966`) | source-verified |
| Review authority exists | `verifyTask` (`src/farmbench/engine/delegation.ts:266`) | source-verified |
| Rejected binding is non-destructive | scheduler qualification returns false; order stays queued | source-verified |

## Trace

- Tool: `assign_task`, `verify_task`
- Mutation: task state
- Symbols: `SPECIALTY_TASK_REQUIREMENTS`
- Class: source-verified

## Assessment

Pass.
