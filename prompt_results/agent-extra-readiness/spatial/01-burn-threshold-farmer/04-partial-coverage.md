# Partial coverage

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Broken — mean dilution  
**Evidence:** runtime-probed, source-verified

## What the design promises

`lat.md/spatial-internals.md#Cell nutrient and spray health:57` says zone/cell overloads never mean-dilute partial coverage.

## What I checked against current source

- `workedFraction` (`coverage.ts:92-99`) measures worked area but is not passed to `qDayRollup` (source-verified).
- `closeNightChunks:779-788` feeds all strip cells into the rollup (source-verified).
- Runtime probe: `qDayRollup({z0:[0.3,1]}, {z0:10})` → 0.65, not worked-only 0.30 (runtime-probed).

## Verdict

Broken — mean dilution.

## Related findings

F2
