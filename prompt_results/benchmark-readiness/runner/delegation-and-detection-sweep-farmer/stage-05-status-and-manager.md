# Stage 05 — Status and manager

## Promise

`delegationStatus` and `createDelegationManager` expose per-task status and enforce budgets.

## Observed

`src/farmbench/runner/delegation.ts#delegationStatus` filters persisted records by worker/status and returns `records` plus the last delegation clocks.

`#createDelegationManager` wraps a session and worker list, looks up the worker for each task (throwing on unknown worker), calls `delegateTask`, and appends results to `manager.records`.

Probe:
```
status filter 400
vague result vague persisted true stateChanged false
forbidden result false DELEGATION_TOOL_FORBIDDEN
```
The manager executed a vague instruction, persisted a record, did not change farm state for a read-only call, and rejected a forbidden tool before dispatch with `DELEGATION_TOOL_FORBIDDEN`.

## Verdict

**Works.** Status filtering and manager orchestration are functional and bounded.

## Fix

None.
