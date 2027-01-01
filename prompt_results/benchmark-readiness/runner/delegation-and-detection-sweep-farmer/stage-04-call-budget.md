# Stage 04 — Call budget

## Promise

A worker's default call budget is 6 (`DEFAULT_MAX_CALLS_PER_TASK`) and exceeding it refuses further calls.

## Observed

`src/farmbench/runner/delegation.ts` defines `const DEFAULT_MAX_CALLS_PER_TASK = 6` and `delegateTask` throws when `task.calls.length > limit`, before executing any call.

Probe:
```
7 calls THREW RangeError delegated task T-big may contain at most 6 calls
```

A custom `worker.maxCallsPerTask` overrides the default. The task call budget is per-task, not a cumulative per-worker counter.

## Verdict

**Works.** Exceeding the budget refuses the task. The public symbol `DEFAULT_MAX_CALLS_PER_TASK` is module-private, matching the stage-03 exposure issue.

## Fix

Export `DEFAULT_MAX_CALLS_PER_TASK` if the docs are expected to link it. If a cumulative worker budget is intended, note that the current implementation caps per-task calls only.
