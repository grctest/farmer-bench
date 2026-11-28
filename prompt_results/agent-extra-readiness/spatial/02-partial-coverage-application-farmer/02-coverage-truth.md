# Coverage truth

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Works for progress, not for raster effects  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Coverage and zones:17-21` says masks track which cells are done and are carried into application.

## What I checked against current source

- `rasterizeOrderCoverage` recomputes worked masks on advance (`work-orders.ts`) (source-verified).
- `workedFraction` (`coverage.ts:92-99`) measures worked area (source-verified).
- The mask is not threaded into the grid nutrient raster (source-verified).

## Verdict

Works for progress, not for raster effects.

## Related findings

F1, F4
