# Stage 7 — Profit

**Verdict: Partially ready.** Heat-driven dumps now move cash, but no fixed-seed cold-chain arm proves that managing the chain pays, and the available mitigation cannot prevent full dumps in sustained heat.

## What works

- Dumps and spoilage reduce sale cash (`registry-livestock-sales.ts:714-753`); cooling actions post real costs (`animal-care.ts:1300-1365`); reference profits are −470,673 / +883,993 / +1,511,275 cents on seeds 1/2/3 with verified flags (`docs/reference/scripted-year-baseline.json:14-45`), so seeds 2–3 clear the floor.
- The `dairy_day_loop` driver exists (`lifecycle-drivers.ts:48-70`) as a dairy probe, though it is not a cold-chain counterfactual.

## What is broken / missing for an agent

- No cold-chain lens in `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) and no protected-vs-naive dairy driver/band; `heat_dome_response` only changes shock frequency.
- Without a capacity-upgrade lever (stage 5), a “protected” arm can only pay repeated emergency resets; there is no capital investment whose NAV saving can be measured.
- `computeDetailedNav` has no milk/tank/dump line (`scoring.ts:1201-1212`), so a counterfactual would have to infer the payoff from cash alone.
- Seed 1 remains unprofitable.

## How to fix

1. Add a `milk_cold_chain` lens (careful = serviced/upgraded cooler + daily collection + timely cool_tank; control = no cooling) with a published NAV/saleable-milk band on seeds 1–3.
2. Add the capacity-upgrade lever (stage 5) so the protected arm represents a real strategy.
3. Add a dump-loss NAV line and rebalance/document seed 1.

## Citations

`lat.md/scoring#NAV and outcomes`; `lat.md/validity-evidence#Baselines`; `docs/reference/scripted-year-baseline.json:14-45`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`; `src/farmbench/runner/lifecycle-drivers.ts:48-70`; `src/farmbench/engine/scoring.ts:1201-1212`.
