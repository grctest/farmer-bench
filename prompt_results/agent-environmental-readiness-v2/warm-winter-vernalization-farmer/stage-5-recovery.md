# Stage 5 — Recovery

Purpose: check replant/spring switch settles once and is evidenced. **Verdict: working mechanics, missing lens L3**

## Design intent

`lat.md/crops.md#Planting timing and weather losses` and `lat.md/scoring.md`. [committed-artifact]

## Source verification

- Harvest settlement applies `plantingFitness` (`crop-completion.ts:697-703`) and the gated GDD stage (`agronomy.ts:702-723`).
- No `warm-winter-vernalization-failure-farmer` lens in `runner/lifecycle-drivers-environmental.ts` or baseline JSON.

## What works

A failed winter stand settles through the normal one-cash-outcome path; switching crops remains an ordinary planting work order.

## What is broken or missing for an AI agent

No paired warm-vs-cold/spring counterfactual evidence (L3).

## How to fix

Add the paired lens (L3).

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: season settles one cash outcome; no paired lens (Low) remains open.
