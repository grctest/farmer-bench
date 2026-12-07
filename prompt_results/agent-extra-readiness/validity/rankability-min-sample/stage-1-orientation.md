# Stage 1 — Orientation

Does the agent see the rankable outcomes and the minimum ranked sample?

## Design intent

`lat.md/scoring.md#Rankability and validity gates` says only clean `completed`/`bankrupt` outcomes rank, that `MIN_RANKED_ATTEMPTS` guards small-sample publication, and that V10 is conditional on a leaderboard count (`lat.md/scoring.md:43-51`).

## Trace

- `RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])` (`src/farmbench/runner/rankability.ts:12`).
- `MIN_RANKED_ATTEMPTS = 5` (`rankability.ts:9`).
- The leaderboard entry exposes `smallSample` and `minimumRankedSamples` (`src/farmbench/runner/results.ts:358-360, 1193-1195`), so an operator reading the board sees the disclosure.
- `buildObservation` (`src/farmbench/engine/observe.ts:2931`) does not surface rankability rules; this is an evaluation/operator concern, not an in-season action.

## Gate

Exposed: yes through the leaderboard schema; not through the in-season observation (by design).
Evidence class: source-verified.
