# Uneven zones

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Works between zones, not within  
**Evidence:** source-verified

## What the design promises

Prompt 3.4 asks that `rollupZoneScalars` weight by acreage so a small zone cannot dominate.

## What I checked against current source

- `rollupZoneScalars` (`field-zones.ts:249`) uses acreage weights (source-verified).
- `zoneStripsForField` maps acres to full-width row strips with largest-remainder rounding (source-verified).
- Within-zone cell means remain unweighted (source-verified).

## Verdict

Works between zones, not within.

## Related findings

F1
