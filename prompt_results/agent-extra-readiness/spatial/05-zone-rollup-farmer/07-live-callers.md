# Live callers

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Mixed  
**Evidence:** source-verified

## What the design promises

Prompt 3.7 asks that `qDayRollup`, `zoneCropValues` and `rollupZoneScalars` be reached from a tick or scoring path.

## What I checked against current source

- `qDayRollup` live at `grid-tick.ts:788`; `zoneCropValues` live at `scoring.ts:1103`; `rollupZoneScalars` live at `field-zones.ts:544` (source-verified).
- `cachedFieldRollup` has no production caller (source-verified).
- No helper is test-only among the three named (source-verified).

## Verdict

Mixed.

## Related findings

F3
