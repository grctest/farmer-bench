# Live callers

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Mixed  
**Evidence:** source-verified

## What the design promises

Prompt 3.5 asks that burn helpers be reached from tool-driven work orders, not only tests.

## What I checked against current source

- `burnFactorsForSoil` live via `crop-nutrients.ts:292` and `kernels.ts:155` (source-verified).
- `spatialNutrientSprayThresholdTable` has no production caller (source-verified).
- `applyCropNutrientUptakeToCell` has no external production caller (source-verified).

## Verdict

Mixed.

## Related findings

F1, F3
