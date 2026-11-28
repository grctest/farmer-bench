# Stage 7 — Profit

**Verdict: Not demonstrated: drought is cosmetic to published economics.**

## Design intent

`lat.md/validity.md` expects moisture-aware decisions rewarded and sensitive-stage exposure punished.

## Traced caller chain

`soilLens("dryland-water-stress-farmer", "soil.N/P/K + organic matter", FERTILE, DEPLETED, …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 142,479) — a soil-fertility response, not a drought one.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `soilLens` patches only N/P/K/OM (`runner/lifecycle-drivers-environmental.ts:748-754,257-264`).

## How to fix

- Real ET/Ky counterfactual with paired drought/control arms and a fixed-seed profitability floor.
