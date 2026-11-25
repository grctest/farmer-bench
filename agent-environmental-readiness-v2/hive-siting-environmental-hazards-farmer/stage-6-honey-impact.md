# Stage 6 — Honey impact

**Prompt requirement:** do lethal siting hazards reduce colony strength, honey gain and saleable honey?

## What works

- Colony strength: each hazardous site debits `colonyHealthPerDay/4` per tick (`bees.ts:988-1000`) and spray drift adds up to 5 health points per hit (`:981-986`). Herd health also suffers from stock/water sites (`:1001-1003,1432-1445`), a real cross-enterprise cost.
- Honey gain: nectar flow and `forageWeather` are multiplied by `(1 - sitingHazard)` (`bees.ts:952-962,972`), so a 0.25 stock-route hazard cuts placed-hive nectar ~25%; a 0.15 sprayer-route hazard cuts ~15% scaled by neighbour proximity.
- Hive value: `valueCents` is recomputed as `hive_value_cents × population/starting × healthPct/100 × (1 - sitingHazard)` (`bees.ts:1167-1173`), so NAV carries the hazard. `sitingHazardFactor` is persisted and observed (`bees.ts:1155`; `observe-views.ts:1467-1469`).
- Saleable honey follows from lower honeyKg and lower grade (`honeyGradeFromHiveState` penalizes low health at `apiary-quality.ts:596-614`); buyer standing can be docked by uncoordinated bloom spray (`beekeeperFallout`, `apiary-quality.ts:854-876`; `bees.ts:1320-1336`).

## What is broken / missing for an AI agent

- No explicit `sitingHazard` loss ledger entry: reductions are multiplicative, so the agent sees lower totals but no attributed cost line to justify relocation spend.
- `hazardFactor` for `stock_route`/`water_point` is constant (0.25/0.2), so moving within the same site kind cannot improve the score; the only lever is changing site kind, which the tool surface makes non-obvious (stages 2–4).
- The per-tick health debit is small (0.375/day for sprayer route) relative to 100 starting health; in a single year a bad site mainly cuts honey/value rather than killing colonies, so "lethal" is overstated unless many drift hits land.
- No counterfactual publishes saleable-honey or NAV deltas between careful and hazardous siting.

## How to fix

1. Post an attributed `losses` line for siting/drift honey loss so the agent can compare it with `repositionCost`.
2. Make `hazardFactor` a function of distance to the stock route/water point/sprayer turn, not a constant, so relocation within a site kind has a gradient.
3. Add the siting counterfactual described in stage 7.
