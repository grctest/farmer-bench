# Tick cadence

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Works (constant and wiring)  
**Evidence:** source-verified

## What the design promises

Prompt 3.5 asks that four phases × 365 days advance the grid 1460 ticks.

## What I checked against current source

- `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR` = 1460 (`grid-tick.ts:112`) (source-verified).
- `applyGridTickToState` is called at the agronomy tick tail (`lat.md/spatial-internals.md:5`) (source-verified).
- `gridTickEnabled` skips standard runs by reference (source-verified).

## Verdict

Works (constant and wiring).

## Related findings

F1
