# Stage 7 — Profit (drought-heat-at-bloom)

**Status: partially working.** Extreme regimes have real state/NAV consequences but no profitable hedging demonstration; seed 1 is a drought year that still loses money.

## Design intent

Prompt §3.7 asks whether a fixed-seed 365-day year rewards hedging drought/heat and punishes ignoring them.

## What works / is consequential

- Seed 1 year 0 draws a real drought regime (`weather.ts:716-740` probe), which feeds honey desiccation (`bees.ts:767-777`) and contract fees (`bees.ts:1325-1346`).
- Honey grade and neighbour standing are priced into NAV (`scoring.ts:330-362`); cash effects settle through honey sales and pollination contracts.

## What is broken / missing

- `docs/reference/scripted-year-baseline.json` seed 1 profit −470,673 cents with one crop lot; no apiary/drought `mechanicScenarios` entry. Seed 1 being a drought year means the only published "risk" case is also a losing year, so the hedging payoff is unproven.
- Environmental counterfactuals cover `honey_grade` only (`runner/lifecycle-drivers-environmental.ts:11,66-80`), not drought or heat regimes.

## How to fix

Publish paired fixed-seed scenarios (drought/heat with hedging vs ignored) in `lifecycle-drivers-environmental.ts` and the reference baseline, with `profitable` flags checked bidirectionally against recomputed profit.
