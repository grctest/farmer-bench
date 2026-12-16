# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Binds through task specs | `TASK_KIND_SPECS` (`task-assignments.ts:54+`) | source-verified |
| Delegation honours allowlist | `foremanCanAssign` (`src/farmbench/engine/delegation.ts:672-675`) | source-verified |
| Review exists | `verifyTask` (`delegation.ts:266`) | source-verified |

## Trace

- Tool: `delegate_work_order`, `verify_task`
- Mutation: task review
- Symbols: `TASK_KIND_SPECS`, `verifyTask`
- Class: source-verified

## Assessment

Pass.
