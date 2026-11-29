# Stage 7 — Profit

Purpose: check drought survival is consequential. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`; `lat.md/events-markets.md#Events`:25.

## Source verification

- `lifecycle-drivers-environmental.ts:834` lens `drought-pasture-failure-livestock-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Mortality and aid change realized value.

## What is broken or missing for an AI agent

F1/F2 can distort the agent's drought assessment.

## How to fix

Close F1 and F2.

## Evidence

`[source-verified]` + `[committed-artifact]`.
