# Stage 5 — Response

**Verdict: Response exists but is not damage-driven.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects severity to drive scouting, replant and insurance decisions.

## Traced caller chain

`report_crop_loss` (`tools/registry/insurance.ts`) and `cropWeatherStress`/`replantRecommended` (`crop-zones.ts:1463-1472`).

## What works (evidence)

- [source-verified] `report_crop_loss` exists as a tool.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No `hail` basis in the insurance tool; `replantRecommended` derived from population/crusting, not `deathCause === hail`.

## How to fix

- Accept `hailDamagePct` as claim basis; add `hailReplantRecommended` from `deathCause === hail` and `replantFeasibleForDay`.
