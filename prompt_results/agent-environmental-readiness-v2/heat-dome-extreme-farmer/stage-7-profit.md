# Stage 7 — Profit

**Verdict: Not demonstrated: dome cosmetic to published economics.**

## Design intent

`lat.md/validity.md` expects a consequential dome reward for planning.

## Traced caller chain

`cropLens("heat-dome-extreme-farmer", …, 160, 40, …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 1,920,000) on an injected yield.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `cropLens` injects a fixed corn stand (`runner/lifecycle-drivers-environmental.ts:759-762`).

## How to fix

- Real dome driver/counterfactual with a NAV band and seed floor.
