# Stage 7 — Profit

**Verdict: Not demonstrated: location does not change published NAV.**

## Design intent

`lat.md/validity.md` expects swath placement to change the bottom line.

## Traced caller chain

`cropLens("hail-swath-farmer", …, 160, 50, …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 1,760,000) on an injected yield.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `cropLens` injects a fixed corn stand (`runner/lifecycle-drivers-environmental.ts:763-766`).

## How to fix

- Real inside-vs-outside centroid counterfactual and seed floor.
