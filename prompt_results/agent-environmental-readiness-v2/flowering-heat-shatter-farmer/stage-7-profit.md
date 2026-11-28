# Stage 7 — Profit

**Verdict: Not demonstrated: heat/shatter cosmetic to published economics.**

## Design intent

`lat.md/validity.md` expects dodging anthesis heat and shatter to be rewarded.

## Traced caller chain

`cropLens("flowering-heat-shatter-farmer", …, 160, 60, …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 1,600,000) on an injected yield.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `cropLens` injects a fixed corn stand (`runner/lifecycle-drivers-environmental.ts:755-758`).

## How to fix

- Real steer-vs-control driver and NAV band; fixed-seed profitability floor.
