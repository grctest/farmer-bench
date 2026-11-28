# Local nutrient deposit

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Broken: no raster effect  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.3 asks that a half-field doubled-rate pass deposit N/P/K only in the worked zone and burn locally.

## What I checked against current source

- `applyFertilizerToZones` is live (`crop-zone-commit.ts:549`) (source-verified).
- It mutates `ZonePlot.soil`, not the grid N/P/K rasters (source-verified).
- `coverageCappedRate(2,0.5) = 1` caps the effective rate (runtime-probed).

## Verdict

Broken: no raster effect.

## Related findings

F1, F2
