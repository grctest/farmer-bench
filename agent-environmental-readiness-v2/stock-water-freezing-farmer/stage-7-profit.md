# Stage 7 — Profit

**Verdict: Partially ready.** Heaters and reserve feed settle real cash, but thirst/head losses are not priced into NAV and no fixed-seed heater counterfactual exists.

## What works

- `installTroughHeater` posts `TROUGH_HEATER_COST_CENTS` to `repairs` and `cash` (`water-operations.ts:233-247`); paddock heaters post utilities (`tools/registry/housing.ts:593-618`); winter top-up debits feed inventory (`livestock-tick.ts:784-802`).
- Thirst reduces sufficiency and head (`livestock-tick-helpers.ts:380-449`), which reduces future product output and cash through normal sale paths.
- Reference year profits are −470,673 / +883,993 / +1,511,275 cents for seeds 1/2/3 with verified flags (`docs/reference/scripted-year-baseline.json:14-45`); seeds 2–3 are profitable.

## What is broken / missing for an agent

- `src/farmbench/engine/scoring.ts:392-393` sums `herd.valueCents`, and no tick path rescales it when thirst mortality cuts `head`; a herd that loses half its head keeps the same livestock NAV. There is no heater/avoided-loss NAV reconciliation line.
- No `stock_water_freeze` lens in `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) and no water driver in `LifecycleDriverId` (`lifecycle-drivers.ts:48-70`); no heated-vs-unheated counterfactual band.
- The scripted reference driver takes no water/heater actions, so the published year is not a water-resilience demonstration; seed 1 remains unprofitable.

## How to fix

1. Scale `herd.valueCents` by `head/priorHead` in `updateLivestock` and add a heater/avoided-loss line to `computeDetailedNav` audits.
2. Add a `stock_water_freeze` lens with careful = heaters + reserves vs control = unheated across seeds 1–3, and publish a NAV band.
3. Keep seed 1 documented or rebalance with external data.

## Citations

`lat.md/scoring#NAV and outcomes`; `lat.md/validity-evidence#Baselines`; `src/farmbench/engine/scoring.ts:392-393`; `src/farmbench/engine/livestock-tick-helpers.ts:380-449`; `src/farmbench/engine/water-operations.ts:233-247`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`; `docs/reference/scripted-year-baseline.json:14-45`.
