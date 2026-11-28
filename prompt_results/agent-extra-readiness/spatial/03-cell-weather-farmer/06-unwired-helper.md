# Unwired helper

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Premise stale; other helpers unwired  
**Evidence:** source-verified

## What the design promises

Prompt section 3.6 asks for live callers of `cellWeatherInputs` and flags it as intentionally unwired.

## What I checked against current source

- `cellWeatherInputs` is called at `grid-tick.ts:575-580` (source-verified).
- `sprayDepositCell` and `standardCellWeatherFor` have no production callers (source-verified).
- `driftExposure01` has no consumer (source-verified).

## Verdict

Premise stale; other helpers unwired.

## Related findings

F1, F4, Now-fixed: premise
