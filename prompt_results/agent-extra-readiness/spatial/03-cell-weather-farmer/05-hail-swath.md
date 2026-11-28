# Hail swath

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Works  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.5 asks that `hailSwathForDay` produce a contiguous seeded band reaching physical quality.

## What I checked against current source

- `hailSwathForDay` (`weather-field.ts:70-104`) derives centre/width/peak from seeded uniforms (source-verified).
- Runtime probe day 80: centreU≈0.324, halfWidthU≈0.110, peak≈0.945, active=true (runtime-probed).
- Swath is applied per cell in `updateDirtyChunks:544-549,638` (source-verified).

## Verdict

Works.

## Related findings

F2
