# Stage 7 — Profit

**Verdict: Not demonstrated: day length is cosmetic to the published economics.**

## Design intent

`lat.md/validity.md` expects a fixed-seed year to reward synchronising stages with light/thermal time.

## Traced caller chain

`cropLens("sunlight-day-length-farmer", …, 160, 60, …)` → `cropTransform` → NAV delta in the committed baseline.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 1,600,000) — but prices an injected corn yield, not a light decision.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents; all `profitable:false`.
- [source-verified] `cropLens(160,60)` injects a fixed corn stand (`runner/lifecycle-drivers-environmental.ts:744-747,272-304`).

## How to fix

- Replace the proxy with a real light/thermal driver and paired scenario, and rebalance seed economics to a NAV floor.
