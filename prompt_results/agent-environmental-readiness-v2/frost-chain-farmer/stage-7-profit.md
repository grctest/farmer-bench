# Stage 7 — Profit

**Verdict: Not demonstrated: the frost chain is cosmetic to published economics.**

## Design intent

`lat.md/validity.md` expects correct chaining rewarded and missed arming punished.

## Traced caller chain

`cropLens("frost-chain-farmer", …, 160, 55, …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 1,680,000) on an injected yield.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `cropLens` injects a fixed corn stand (`runner/lifecycle-drivers-environmental.ts:767-770`).

## How to fix

- Real armed-vs-unarmed driver and NAV band; seed floor.
