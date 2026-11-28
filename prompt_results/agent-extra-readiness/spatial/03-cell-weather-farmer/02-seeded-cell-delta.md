# Seeded cell delta

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Works  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.2 asks that two `cellDelta` calls at the same seed/day be identical.

## What I checked against current source

- `cellDelta` keys draws on `(seed, weather stream, day, chunk phase, cellRngIndex)` (`weather-field.ts:123-148`) (source-verified).
- Runtime probe: two calls at seed 1, day 80, cell 100 returned identical deltas (runtime-probed).
- Sample delta: tempDeltaC≈-0.449, precipFactor≈0.985, hailSwath01=0, driftExposure01=0 (runtime-probed).

## Verdict

Works.

## Related findings

F1 (drift discarded)
