# Stage 7 — Profit

**Verdict: Not demonstrated: wetness-aware control is cosmetic to published economics.**

## Design intent

`lat.md/validity.md` expects wetness-aware control rewarded and neglect punished.

## Traced caller chain

`cropLens("humidity-leaf-wetness-disease-farmer", …, 160, 65, …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 1,520,000) on an injected yield.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `cropLens` injects a fixed corn stand (`runner/lifecycle-drivers-environmental.ts:778-784`).

## How to fix

- Real treated-vs-neglected counterfactual and seed floor.
