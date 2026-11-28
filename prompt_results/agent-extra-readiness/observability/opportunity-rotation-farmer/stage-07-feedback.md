# Stage 7 — Feedback

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — feed updates after action and over time..

## What works
- Opportunities are rebuilt from current state each round; relevance and availability are re-evaluated after mutations.
- The observation cache is keyed on state identity (`observe.ts#OBSERVATION_CACHE`, 638).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe.ts#buildObservation` + `OBSERVATION_CACHE`.
- runtime-probed: seed 1 day-40/90/150/220/300/360 snapshots show the slice changing over the season.

## Stage verdict
PASS — feed updates after action and over time.
