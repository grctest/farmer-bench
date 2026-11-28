# Geometry

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Works  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.2 asks that `createGridRef` yield expected rows/cols/chunks at 1 m.

## What I checked against current source

- `gridGeometryFor`/`createGridRef` derive rows/cols/cells from metres (source-verified).
- Runtime probe 20×20 m at 1 m → 20 rows, 20 cols, 400 cells, 1 chunk (runtime-probed).
- `CHUNK_CELLS` = 64 used consistently (`lat.md/spatial-internals.md#Cell addressing and hashing:21`) (source-verified).

## Verdict

Works.

## Related findings

Now-fixed: addressing
