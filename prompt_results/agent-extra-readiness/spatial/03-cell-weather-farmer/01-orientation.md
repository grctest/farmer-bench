# Orientation — grid weather and LOD notices

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Gap: no grid-weather read  
**Evidence:** source-verified

## What the design promises

Prompt 3.1 asks whether an agent sees grid weather state and LOD downgrade notices before acting.

## What I checked against current source

- `GRID_LOD_DOWNGRADE` notice is emitted at `grid-tick.ts:836-849` (source-verified).
- No tool exposes grid weather deltas or the LOD notice payload (source-verified).
- Grid exists only under `realism_v1`; standard is a no-op (`gridTickEnabled:287-292`) (source-verified).

## Verdict

Gap: no grid-weather read.

## Related findings

F2
