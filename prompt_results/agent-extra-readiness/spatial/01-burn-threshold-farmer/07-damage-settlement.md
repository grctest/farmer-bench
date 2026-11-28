# Damage settlement

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Works for grid-origin damage; gaps on applied damage  
**Evidence:** source-verified

## What the design promises

Prompt 3.7 asks that a burned cell reduce `qDayRollup` quality, yield or NAV in the same seeded run.

## What I checked against current source

- `closeDayCell` writes `field.qDay` per cell (`grid-tick.ts:761`) and `qDayRollup` produces field quality (source-verified).
- `gridQualityFactorFor` feeds scoring (source-verified).
- Tool-applied deposits never enter the raster, and within-zone dilution masks worked-cell damage (source-verified).

## Verdict

Works for grid-origin damage; gaps on applied damage.

## Related findings

F1, F2, F4
