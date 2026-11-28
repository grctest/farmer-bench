# Stage 7 — Profit

**Verdict: Not demonstrated: drift cosmetic to published economics.**

## Design intent

`lat.md/validity.md` expects wind-smart timing to be rewarded.

## Traced caller chain

`soilLens("wind-drift-downwind-exposure-farmer", "soil.organicMatterPct + N", …)` → NAV delta.

## What works (evidence)

- [committed-artifact] Lens counterfactual passes (deltaCents 142,479) on a fertility response.

## What is broken or missing for an AI agent (evidence)

- [committed-artifact] Seeds 1/2/3 all `profitable:false`.
- [source-verified] `soilLens` patches N/P/K/OM (`runner/lifecycle-drivers-environmental.ts:771-777`).

## How to fix

- Drift-specific counterfactual and NAV band; seed floor.
