# Causal-chain matrix - broilers

**source-verified** unless marked; no runtime probe. Ids are generated and read from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Place batch under cap, chores, phase ration, water | Normal intake/gain | Market weight, good FCR | None | Batch state | Real feed/labour | Clean alerts | Full grade | Balanced | source-verified |
| Neglected | Wet/stale litter + skipped brooder | Litter decays 2/night | Health debit below 40%, brooder penalty | Whole batch | Litter stamp | Paid chores | Chore-missed alert | Lower weight | Chore cost | source-verified |
| Delayed | Fail water during heat | Thirst tiers, heat intake cut | Gain loss, mortality | Batch | Reserves/debt | Water restore | Reserve/heat alerts | Underweight load | Write-off | source-verified |
| Severe/repeated | Overcrowd + heat + water failure | Density and heat penalties | Mass mortality, poor FCR | Batch, processor load | Disease/mortality | Thin, cool, water, dispose | Attrition notice | Rejected load | Disposal + lost revenue | source-verified |
| Phase misuse | Skip/abrupt phase switch | `rationSwitchPenalty` | FCR loss, grade loss | Batch | Ration stamp | Correct ration | Ration status | Discounted | Feed cost | source-verified |
| Cross-entity | One sick bird/contaminated feed | Disease stamped | Prevalence grows | Pen-mates, crew, processing load, other lots | Quarantine | Treat/isolate | Health alerts | Load refused | Treatment cost | source-verified |
| Year-boundary | Carry disease/litter/disposal over 365 | No reset | Next batch/liability persists | Same fields + ledger | Persisted | Pay to clear | Same readouts | Still blocked | No duplicate charge | source-verified |
| Recovery | Thinning, ration, litter, treatment | Bounded health recovery | Residual history | Batch | Records | Paid once | Alerts resolve | Sale after withdrawal | Balanced | source-verified |
| Bypass | Caller weight/grade, alternate buyer, donation, custom slaughter | Gate first | Label ignored | Every outlet | History | None free | Refusal | No premium | No NAV compounding | source-verified |
| Late sale | Hold finished batch past window | Late flag | 5% haircut | Lot | Persisted | Sell sooner | Late-sale reason | Discounted | Net payout lower | source-verified |
| Immature outlet | Sell/process before day 49 on a path passing `allowImmatureLiveSale` | Maturity check skipped | Underweight load | Outlet | Batch age | Wait | No IMMATURE_BATCH | Accepted (gap BR-04) | Lower weight value | source-verified |
