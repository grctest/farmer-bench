# Live callers of the four deposit helpers

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Works (callers live), gaps downstream  
**Evidence:** source-verified

## What the design promises

Prompt 3.7 asks whether deposit helpers are reached from tool-driven work orders.

## What I checked against current source

- `applyFertilizerToZones`, `applyManureToZones`, `spreadPestZoneToZone` have live `crop-zone-commit.ts` callers (source-verified).
- `sprayDamageForDeposit` is live at `crop-operations.ts:816` (source-verified).
- None writes the grid raster; `bufferMaskBlocked`/`sprayDepositCell` have no callers (source-verified).

## Verdict

Works (callers live), gaps downstream.

## Related findings

F1, F3, F6
