# Crop and spray outcome

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Partial: crop reached, spray drift not  
**Evidence:** source-verified

## What the design promises

Prompt 3.7 asks that per-cell values reach crop development/yield and any spray outcome, and whether `driftExposure01` has a consumer.

## What I checked against current source

- `qDay` reaches scoring through `gridQualityFactorFor` (source-verified).
- Convective-rain correlation is a coefficient only, not a storm generator (source-verified).
- No consumer prices `driftExposure01` (source-verified).

## Verdict

Partial: crop reached, spray drift not.

## Related findings

F1, F4
