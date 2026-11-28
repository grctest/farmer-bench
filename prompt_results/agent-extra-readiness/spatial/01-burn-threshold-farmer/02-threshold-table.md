# Threshold table

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Works as documentation; unwired as authority  
**Evidence:** runtime-probed, source-verified

## What the design promises

`lat.md/spatial-internals.md#Cell nutrient and spray health:59-61` names the N/P/K and spray triggers and says the table pins them.

## What I checked against current source

- `spatialNutrientSprayThresholdTable` (`spatial-nutrients-spray-health.ts:117-192`) returns 12 descriptive rows (runtime-probed).
- No production caller; constants and `burnFactorsForSoil` are the enforced authority (source-verified).
- Scalar and grid paths both call `burnFactorsForSoil` (`crop-nutrients.ts:292`, `kernels.ts:155`) (source-verified).

## Verdict

Works as documentation; unwired as authority.

## Related findings

F3
