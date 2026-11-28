# Stage 5 — Count reconciliation

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — doc count (8) matches source cap (8)..

## What works
- `lat.md/tools.md#Observations` now states "up to eight, capped by `MAX_OBSERVED_OPPORTUNITIES`" and describes relevance ordering — the stale "doc says four" claim is gone.
- `--seed 1` observations carried 8 opportunities with `id`, `tool`, `label`, `requires`, `enablingTool` on each entry (observe.ts 2523–2537).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- committed-artifact: `lat.md/tools.md#Observations` (updated contract).
- source-verified: `engine/observe.ts#buildObservation` opportunity projection.
- runtime-probed: `--seed 1` opening 8 entries; every sampled entry had `tool` and `requires`.

## Stage verdict
PASS — doc count (8) matches source cap (8).
