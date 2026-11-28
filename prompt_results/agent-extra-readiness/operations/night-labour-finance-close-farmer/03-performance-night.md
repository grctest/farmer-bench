# Performance night

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/machinery-labor.md#Worker performance and coaching:77` says finished tasks fold into a rolling quality score at Night.

## What I checked against current source

- `advanceWorkerPerformanceNight` (`worker-performance.ts:232`) is called at `labor-system.ts:688`, immediately after delegation (source-verified).
- Runs with no lifecycle tasks are unchanged (source-verified).
- No alternative caller reorders it relative to finance (source-verified).

## Verdict

Works.

## Related findings

F3
