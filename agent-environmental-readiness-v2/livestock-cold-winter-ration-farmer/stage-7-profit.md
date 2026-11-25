# Stage 7 — Profit

**Verdict: Partially ready.** Winter mechanics settle real costs and survival outcomes, but no published arm isolates winter preparation and seed 1 is still unprofitable.

## What works

- Extra winter hay/silage and bedding are bought from inventory and posted to the ledger (`livestock-tick.ts:784-802`, `livestock.ts:406-433`); shelter and heater purchases post cash (`registry-livestock-followups.ts:822-845`, `water-operations.ts:233-247`).
- Mortality reduces head and therefore future milk/product revenue (`livestock-tick-helpers.ts:437-449`); dual-basis scoring closes the year (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- `docs/reference/scripted-year-baseline.json:14-45` now shows profits of −470,673 / +883,993 / +1,511,275 cents for seeds 1–3; seeds 2–3 are profitable (prior “no profitable seed” finding resolved).

## What is broken / missing for an agent

- No winter-specific driver/counterfactual. `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no winter/wind-chill lens, `LifecycleDriverId` (`lifecycle-drivers.ts:48-70`) has no `winter_ration` driver, and the stocked “Hard winter” scenario (`scenario-library.ts:315-317`) has no paired careful/control arm.
- Because `herd.valueCents` is not head-scaled (`scoring.ts:392-393`), a herd saved from winter mortality does not gain livestock NAV; the counterfactual would understate the payoff even if added.
- The scripted driver feeds a flat ration with no winter decisions, so the published year is not a winter-preparedness demonstration.

## How to fix

1. Add a `winter_readiness` lens (careful = housed + uplifted ration + bedding + heaters vs control = open/unfed) to `ENVIRONMENTAL_LENSES` and a paired `winter_ration`/`winter_neglect` driver with a published NAV band.
2. Scale `herd.valueCents` by head in `updateLivestock`.
3. Document that seed 1 remains unprofitable by design, or rebalance with external economic data.

## Citations

`lat.md/scoring#NAV and outcomes`; `lat.md/validity-evidence#Baselines`; `src/farmbench/engine/scoring.ts:392-393`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`; `src/farmbench/runner/lifecycle-drivers.ts:48-70`; `src/farmbench/runner/scenario-library.ts:315-317`; `docs/reference/scripted-year-baseline.json:14-45`.
