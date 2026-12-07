# Stage 4 - Stone damage and bruise dockage

Question: do stones damage work and dock quality at settlement?

## Design intent

`lat.md/enterprise-economics.md`: stone load is 0-3, bruise dockage 0.04 per load and damage probability 0.1 per load (capped 0.3), with crop sensitivity (root 1.5x, small grain 0.5x, fruit 0.6x, oilseed 0.7x).

## What works

- `stoneBruiseDockagePct` (`src/farmbench/engine/soil-grading.ts:336`) returns `load * 0.04` and `stoneDamageProbability` (`soil-grading.ts:342`) returns `min(0.3, load * 0.1)`.
- At harvest, `stoneDockage` multiplies dockage by crop sensitivity (`src/farmbench/engine/crop-completion-harvest.ts:693`).
- Machine damage is rolled with `stoneDamageProbability` and posts a repair cost (`crop-completion-harvest.ts:268`).
- `stoneCeilingByCrop` and `stoneBruiseRiskPct` publish a crop-specific decision threshold and projected loss.

## What is broken or missing for an AI agent

- Machine damage is gated behind `rockOutcome.damageCostCents > 0` before `stoneDamageProbability` is even consulted (`crop-completion-harvest.ts:267`), so a stony field only takes damage when a separate rock outcome already fires.
- Stone load is read from the field but the agent is not told the current load or the projected dockage in the compact observation.

## How to fix

- Consult `stoneDamageProbability` independently of `rockOutcome.damageCostCents`.
- Publish `stoneLoad` and `stoneBruiseRiskPct` in the field status with the stone-pick enabling tool.
