# Stage 7 — Profit

**Verdict: Partially ready.** Protection actions settle real costs and survival outcomes, but no fixed-seed counterfactual demonstrates that protecting young stock pays, and seed 1 remains unprofitable.

## What works

- Shelter ($0–$600), microclimate/brooder and creep actions post real cash or stamped state (`registry-livestock-followups.ts:822-845`, `registry-livestock-husbandry.ts:1120-1213`), and neonatal head loss reduces future product output.
- `docs/reference/scripted-year-baseline.json:14-45` now shows −470,673 / +883,993 / +1,511,275 cents for seeds 1/2/3 with profitability flags verified; seeds 2–3 clear the floor (prior “no profitable seed” finding resolved).

## What is broken / missing for an agent

- No `newborn_protection` lens in `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`), no cold-wet/newborn driver in `LifecycleDriverId` (`lifecycle-drivers.ts:48-70`), and no protected-vs-neglect scenario band.
- `herd.valueCents` is not head-scaled (`scoring.ts:392-393`), so retained calves do not increase livestock NAV directly; the counterfactual would under-report the payoff.
- The scripted reference driver does not perform any newborn-protection actions.

## How to fix

1. Add a `neonatal_protection` lens (careful = barn + dry bedding + warmed brooder/creep; control = open/damp) and paired drivers with a published NAV band on seeds 1–3.
2. Scale `herd.valueCents` by head in `updateLivestock` and add a reconciliation line for neonatal losses.
3. Keep seed 1 documented as unprofitable or rebalance with external data.

## Citations

`lat.md/scoring#NAV and outcomes`; `lat.md/validity-evidence#Baselines`; `src/farmbench/engine/scoring.ts:392-393`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`; `src/farmbench/runner/lifecycle-drivers.ts:48-70`; `docs/reference/scripted-year-baseline.json:14-45`.
