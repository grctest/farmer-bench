# Thermal and hail channels

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

Prompt 3.4 asks that temp delta feed GDD/thermal quality and swath debit physical quality.

## What I checked against current source

- GDD tick uses `cellInputs.tMinC/tMaxC` including `delta.tempDeltaC` (`grid-tick.ts:616-622`) (source-verified).
- `physicalQuality: Math.max(0, 1 - 0.5 * delta.hailSwath01)` at `:638` (source-verified).
- Both channels accumulate into `qDay` at Night close (source-verified).

## Verdict

Works.

## Related findings

F2 (observability)
