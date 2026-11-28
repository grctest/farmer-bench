# Stage 4 — Noisy fidelity

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS — values only, no ids/counts/state changes..

## What works
- `noisy` rewrites only values: `transformFields` (98–117) perturbs soilWaterMm/temperature/gdd; `transformHerds` (120–150) perturbs healthPct/feedReserveKg; `ambiguousAlerts` (163–178) may add a clearly labeled ambiguous alert.
- Runtime probe: field `soilWaterMm` 80 -> 84.17; field ids and count unchanged; state/settlement untouched (pure copy).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `runner/observability.ts#transformFields`, `#transformHerds`, `#ambiguousAlerts`.
- runtime-probed: value changed, ids/count stable.

## Stage verdict
PASS — values only, no ids/counts/state changes.
