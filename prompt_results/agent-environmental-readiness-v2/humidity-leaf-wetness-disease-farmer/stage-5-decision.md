# Stage 5 — Decision

**Verdict: Tools reachable, decision signal missing.**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` expects pressure to time scouting and fungicide decisions.

## Traced caller chain

`scout_field`/spray work orders → `crop-interventions.ts#diseaseWindowSprayValue:410-433`.

## What works (evidence)

- [source-verified] Scouting and spray work orders mutate disease state; `diseaseWindowSprayValue` exists.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No `sprayRecommendation` tied to forecast pressure/economic threshold is published to the agent.

## How to fix

- Publish a recommendation from forecast pressure and `diseaseWindowSprayValue` with an enabling tool.
