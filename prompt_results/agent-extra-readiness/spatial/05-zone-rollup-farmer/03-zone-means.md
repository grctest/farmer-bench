# Zone means

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Broken — within-zone dilution  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.3 asks that zone means be weighted by worked area or acreage rather than a plain arithmetic cell mean.

## What I checked against current source

- `qDayRollup:1209-1213` takes an arithmetic mean of all cells in the zone (source-verified).
- Acreage weighting is applied only *between* zones (`:1214-1220`) (source-verified).
- Runtime probe `[0.3,1] @10ac` → zone 0.65, not worked-only 0.30 (runtime-probed).

## Verdict

Broken — within-zone dilution.

## Related findings

F1
