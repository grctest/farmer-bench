# Stage 7 — Feedback

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: PASS — update works; actionability still missing..

## What works
- `buildObservation` rebuilds `readiness` from current state every round (`observe.ts#buildObservation` 2377–2383; context 2397) so reason strings update after care work.
- The observation cache keys on state identity, so mutations invalidate it.

## What is broken / missing for an AI agent
- Feedback is reason-level only: the agent cannot confirm the exact chore was settled because no due day/tool was present before the action.

## How to fix
- After F1–F3 land, confirm the `dueDay` disappears or flips to `nextDueDay` in the next round; no state-path change needed.

## Evidence
- source-verified: `engine/observe.ts#buildObservation` and `OBSERVATION_CACHE` (638).
- runtime-probed: day-1 readiness present; subsequent rounds rebuilt from state (cache key includes full state identity).

## Stage verdict
PASS — update works; actionability still missing.
