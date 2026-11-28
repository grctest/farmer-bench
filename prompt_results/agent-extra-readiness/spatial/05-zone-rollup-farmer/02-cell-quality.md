# Cell quality

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

Prompt 3.2 asks that `qDayForCell` produce bounded, GDD-weighted quality.

## What I checked against current source

- `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) throws unless sensitivities sum to 1 (source-verified).
- Uses a geometric blend so one failed channel drives quality toward zero (source-verified).
- Fed by `closeDayCell` accumulators in the live tick (source-verified).

## Verdict

Works.

## Related findings

F1
