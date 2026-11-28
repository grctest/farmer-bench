# Stage 3 — Full fidelity

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS — full view matches raw `buildObservation` output..

## What works
- `applyObservability` returns the input unchanged when `level === 'full'` (189–190).
- Runtime probe: `full === finalObs` by reference identity — byte-identical, not a copy.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `runner/observability.ts#applyObservability` (189–190).
- runtime-probed: seed 1 `--seed 1` day-360 observation, full projection returned the same object.

## Stage verdict
PASS — full view matches raw `buildObservation` output.
