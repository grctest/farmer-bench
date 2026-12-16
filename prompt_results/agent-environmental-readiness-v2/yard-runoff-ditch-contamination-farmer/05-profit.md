# Stage 5 — Profit

Question: does a fixed-seed wet year show a real standing or compliance cost versus a contained yard counterfactual?

## What works

- **source-verified** the sediment-loss half is priced: a degraded waterway debits soil every Night and lowers yield, so a wet year with poor waterways does cost NAV.
- **source-verified** containment is conceptually cheap to model (a structure or a berm) and the routing helper already prices its benefit in risk terms.

## Gaps

- **source-verified** the yard-routing half cannot produce any standing or compliance cost: containment is hardcoded true and a routed yard emits only a notice. The counterfactual "uncontained yard" cannot even be instantiated through the public surface.
- **committed-artifact** no paired lens exists; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` covers yard
  containment.
- Without a priced consequence, the "profit" stage is unanswerable rather than negative: there is nothing for the year to reward or punish.

## Fix

- Wire the containment state and the complaint/cleanup consequence first (stage 4), then add a `yard_contained`/`yard_uncontained` lens with a wet opening and a NAV metric.
