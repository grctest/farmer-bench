# Orientation — per-cell nutrient/spray state

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Gap: tools expose no cell quality  
**Evidence:** source-verified

## What the design promises

Prompt 3.1 asks whether `get_field_status`/observation exposes per-cell nutrient/spray state and cellM under `--seed 1`

## What I checked against current source

- `get_grid_status` returns `cellM`, checksum and moisture only (`tools/registry/grid.ts:39-75`) (source-verified).
- `buildObservation` publishes field scalars, not `qDayByZone`/`nutrientQByZone` (source-verified).
- Per-cell burn requires `realism_v1` + grid ref + zones; standard returns state by reference (`gridTickEnabled:287-292`) (source-verified).

## Verdict

Gap: tools expose no cell quality.

## Related findings

F4, F5
