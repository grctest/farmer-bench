# Coverage cap

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Works (notice emitted), unstructured  
**Evidence:** source-verified

## What the design promises

Prompt 3.6 asks that exceeding `WORK_ORDER_MASK_CELL_CAP` return null coverage with a logged, observable fallback.

## What I checked against current source

- `WORK_ORDER_MASK_CELL_CAP` = 100,000 (`work-orders.ts:762`); `noteMaskFallback` called at `:1018,1026,1037` (source-verified).
- Scheduler routes the note to a `WORK_ORDER_MASK_FALLBACK` effect (`scheduler/index.ts:959-965`) (source-verified).
- Notice carries only code/message (source-verified).

## Verdict

Works (notice emitted), unstructured.

## Related findings

F3, Now-fixed: silent null
