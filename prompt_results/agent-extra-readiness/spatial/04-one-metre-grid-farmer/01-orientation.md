# Orientation — grid existence, cellM, gating

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Gap: cellM visible, degradation not  
**Evidence:** source-verified

## What the design promises

Prompt 3.1 asks whether the agent sees grid existence, cell size and ruleset gating before relying on cell data.

## What I checked against current source

- `get_grid_status` returns `cellM` when a grid world is attached (`tools/registry/grid.ts:69-74`) (source-verified).
- `gridTickEnabled:287-292` gates on ruleset + grid ref + zones (source-verified).
- No `lodDegraded`/`lodWarning` in the same view (source-verified).

## Verdict

Gap: cellM visible, degradation not.

## Related findings

F2
