# Causal-chain matrix - layer hens and eggs

**source-verified** unless marked; no runtime probe. Ids are generated and read from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Feed/water, chores, daily collection | Reserve drawn, litter managed, eggs booked | Lay and shell quality hold | None | Flock + lots | Real chore cost | Clean alerts | Premium eggs | Balanced | source-verified |
| Neglected | Skip feed/water | Hunger/thirst tiers | Health/condition loss, mortality | Flock | Reserves/debt | Feed/water | Reserve alerts | Lower yield | Write-off | source-verified |
| Delayed | Skip litter/brooder chores | Litter decays 2/night | Health debit below 40%, brooder penalty | Whole flock | Litter stamp | Paid chore | `SPECIES_CHORE_MISSED` | Fewer eggs | Chore cost | source-verified |
| Uncollected | Skip `collect_eggs` nights | Floor-egg age grows | Broken/contaminated share with broodiness debit | Egg lot | Floor seams | Collect or paid disposal | `FLOOR_EGG_DEGRADED` | Contaminated lot refused | Disposal loss | source-verified |
| Cold chain | Hold eggs warm/stored too long | Stale lot grade steps down | B/C grade | All outlets | Lot grade persists | Re-grade cannot upgrade | `EGG_COLD_CHAIN`/`EGG_STALE` | Discounted | Shell multiplier | source-verified; warm branch caveat LY-01 |
| Severe/repeated | Overcrowd + disease + skipped collection | Disease quarantine + litter decay | Flock-wide outbreak, depopulation | Flock, crew, buyers | Quarantine/depopulation history | Treat, standstill, depopulate | HPAI notices | Refused lot | Indemnity once | source-verified |
| Cross-entity | One sick bird in clean flock | Disease stamped | Prevalence grows | Litter/air/feed/water/crew | Persisted | Vaccinate/treat/isolate | Health alerts | Movement blocked | Treatment cost | source-verified |
| Year-boundary | Carry litter/disease/uncollected units over 365 | No reset | Next-year eggs still graded down | Same fields | Persisted | Pay to clear | Same readouts | No premium conversion | No duplicate indemnity | source-verified |
| Recovery | Feed, chores, collect, treat | Bounded health recovery | Residual disease history | Flock | Records | Paid once | Alerts resolve | Sale resumes | Balanced | source-verified |
| Bypass | Caller egg premium, alternate buyer, donation, feed diversion | Gate and multiplier read state | Label ignored | Every outlet | Lot history | None free | Refusal/discount | No premium mint | No NAV compounding | source-verified |
| Depopulate then resell | Sell hens/eggs after depopulation | Head removed | Buyer uses history | Lots | Depopulation record | Replacement only | Sale gate | Refused/no double indemnity | No NAV compounding | source-verified |
