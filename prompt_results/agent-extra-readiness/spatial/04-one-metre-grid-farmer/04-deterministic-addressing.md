# Deterministic addressing

**Audit lens:** 04 one metre grid farmer  
**Stage verdict:** Works  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.4 asks that `cellRngIndex` give stable per-cell draws across layouts/layer uses.

## What I checked against current source

- `cellRngIndex` packs chunk offset×256+salt (`grid.ts:157`) (source-verified).
- Runtime probe cell 123 salt 0/10 → 99072/99082, stable across calls (runtime-probed).
- Used by `weather-field.ts:124` and `layers.ts:147` (source-verified).

## Verdict

Works.

## Related findings

Now-fixed: addressing
