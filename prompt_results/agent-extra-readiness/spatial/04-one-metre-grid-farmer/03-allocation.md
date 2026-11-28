# Allocation

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

Prompt 3.3 asks whether `allocFieldGrid` really allocates rasters per layer.

## What I checked against current source

- `allocFieldGrid` (`layers.ts:97-129`) allocates one Float32Array per `LAYER_NAMES` entry and fills N/P/K/pH/OM/moisture (source-verified).
- Live callers at `grid-tick.ts:409` and `io.ts:86` (source-verified).
- 18 SoA layers documented in `lat.md/spatial-realism.md#Grid truth:21` (source-verified).

## Verdict

Works.

## Related findings

Now-fixed: allocation
