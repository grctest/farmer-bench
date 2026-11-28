# Visible degradation

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Gap  
**Evidence:** source-verified

## What the design promises

Prompt 3.7 asks that cap fallback and LOD degradation be observable through state/observation, not only an internal log.

## What I checked against current source

- `GRID_LOD_DOWNGRADE` notice and `lodDegraded` flag exist in state (`grid-tick.ts:836-881`) (source-verified).
- `liveGridSummary` omits both; `lastGridTickStats()` has no tool consumer (source-verified).
- Mask fallback is a notice with prose only (source-verified).

## Verdict

Gap.

## Related findings

F2, F3
