# Stage 7 - Profit

How do prompt, late, compost, renderer, buried and neglected disposal compare through charges, disease, standing, cash and NAV?

Evidence class: **source-verified** unit economics only. **No 365-day run was executed**, so no NAV, seed or profitability claim is made. Economic viability: **not established**.

## Source-verified unit economics

| Path | Cost (cents) | Reachable? | Other consequences | Exact symbol |
| --- | --- | --- | --- | --- |
| Husbandry render (default) | 5,000 | yes | records duty; clears dead rows; late fine if late | `src/farmbench/tools/registry/animal-care.ts` lines 724-731, 733-751 |
| Husbandry compost | 1,500 | **no** (F2: method not expressible) | needs bedding <= 30 days | same, lines 695-723 |
| Predation render | 1,800 | **no** (F1) | records duty; diseaseFactor 0.75 | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `#chooseDisposalMethod` |
| Predation compost | 400 | **no** (F1) | diseaseFactor 0.85 | same |
| Predation bury | 600 | **no** (F1) | diseaseFactor 1 | same |
| Late fine | 15,000 | yes, at the disposal call | -2 health points | `LATE_DISPOSAL_FINE_CENTS`, `animal-care.ts` |
| Night compounding | 2,250 first charge, cap 30,000 | yes | neighbour complaint, enteric outbreak risk | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` |
| Neglect | 0 disposal cost | yes | compounding + complaint + outbreak; dead rows keep the sale gate blocked | same |

## Assessment

The economically rational disposal method (predation compost, 400) is unreachable and the only working method (husbandry render, 5,000) is the most expensive non-neglected one - 12.5x the cheapest engine price and 2.8x the engine's own renderer price. The late fine (15,000) dominates every method cost. Compounding is real but effectively a single 2,250-cent charge per death (F4), so the marginal penalty for leaving carcasses is weak relative to the 15,000 late fine.

These are structural economics, not a profitability result. Persona profitability needs a fixed-seed 365-day `realism_v1` run, which this audit did not execute.
