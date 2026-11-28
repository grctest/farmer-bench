# Burn evaluation

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Works for parity; not for tool-applied deposits  
**Evidence:** source-verified

## What the design promises

Prompt 3.3 asks that a half-covered over-rate pass burn per cell at the same severity as the scalar path.

## What I checked against current source

- `burnFactorsForSoil` uses identical arithmetic in scalar and grid paths (source-verified).
- Grid burn reads N/P/K rasters written only at alloc/seed (`layers.ts:109-111,150-152`) (source-verified).
- Tool applications write `zoneSoils` via `crop-zone-commit.ts:547-557`, never the raster (source-verified).

## Verdict

Works for parity; not for tool-applied deposits.

## Related findings

F1
